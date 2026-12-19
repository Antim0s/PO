"""Przypadki użycia mieszkańca: przeglądanie, poparcie, zgłaszanie usterki."""
from __future__ import annotations

import threading
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.domain.credibility import (
    calculate_credibility_weight,
    get_current_status,
    get_support_weight,
    parse_iso_datetime,
    suggest_priority,
)
from app.domain.geo import haversine_distance_meters
from app.domain.rules import CLOSED_STATUSES
from app.exceptions import DomainValidationError, ForbiddenError, NotFoundError
from app.models.accounts import MieszkaniecModel
from app.models.dictionaries import KategoriaUsterkiModel
from app.models.reports import (
    PoparcieZgloszeniaModel,
    WpisHistoriiStatusuModel,
    ZdjecieZgloszeniaModel,
    ZgloszenieModel,
)
from app.schemas.common import LokalizacjaDto
from app.schemas.resident import (
    KontoMieszkancaDto,
    NoweZgloszenieDto,
    NoweZgloszenieRequest,
    PodobneZgloszenieDto,
    WpisPublicznyDto,
    ZgloszeniePubliczneDto,
    ZgloszenieSzczegolyDto,
)
from app.services.mappers import to_kategoria_dto
from app.services.photos import decode_photos, delete_photo, save_photo
from app.services.reports_service import _fetch_report_or_404, _report_query

# REQ007 AC-01: statusy widoczne publicznie (NOWE, ODRZUCONE, DUPLIKAT są ukryte)
PUBLIC_STATUSES = (
    "ZWERYFIKOWANE",
    "PRZYJETE_DO_REALIZACJI",
    "W_TRAKCIE_NAPRAWY",
    "ROZWIAZANE",
)
# RB-01: limit nowych zgłoszeń na 24 h
DAILY_LIMITS = {"EMAIL_PODSTAWOWY": 2, "ZEWNETRZNY_IDP_ZWERYFIKOWANY": 10}
SIMILAR_RADIUS_METERS = 150  # RB-05
# numer referencyjny = max + 1, więc generowanie i zapis muszą być atomowe
_CREATE_LOCK = threading.Lock()
MIN_DESCRIPTION_LENGTH = 20  # REQ001 AC-01


@dataclass(frozen=True)
class ObszarMapy:
    """Prostokąt widocznego fragmentu mapy (pin obszarMapy)."""

    min_lat: float
    max_lat: float
    min_lon: float
    max_lon: float


def _to_konto_dto(m: MieszkaniecModel) -> KontoMieszkancaDto:
    return KontoMieszkancaDto(
        email=m.email,
        poziomWeryfikacji=m.poziom_weryfikacji,  # type: ignore[arg-type]
        statusKonta=m.status_konta,  # type: ignore[arg-type]
    )


def list_konta(db: Session) -> list[KontoMieszkancaDto]:
    rows = db.scalars(select(MieszkaniecModel).order_by(MieszkaniecModel.email)).all()
    return [_to_konto_dto(m) for m in rows]


def get_konto(db: Session, email: str | None) -> KontoMieszkancaDto:
    """Diagram „Zgłaszanie usterki”: Sprawdź status konta mieszkańca (REQ001 AC-06).

    Status jest zawsze czytany z bazy, bo może się zmienić w trakcie sesji,
    np. po automatycznej blokadzie za spam (RB-03, REQ013 AC-01).
    """
    return _to_konto_dto(get_resident(db, email))


def get_resident(db: Session, email: str | None) -> MieszkaniecModel:
    mieszkaniec = db.get(MieszkaniecModel, email) if email else None
    if mieszkaniec is None:
        raise ForbiddenError("Wybierz konto mieszkańca na ekranie startowym.")
    return mieszkaniec


def _ensure_active(mieszkaniec: MieszkaniecModel) -> None:
    if mieszkaniec.status_konta == "ZABLOKOWANE":
        raise ForbiddenError(
            "Twoje konto zostało zablokowane z powodu naruszenia regulaminu. "
            "Dodawanie nowych zgłoszeń jest niemożliwe."
        )
    if mieszkaniec.status_konta != "AKTYWNE":
        raise ForbiddenError("Konto oczekuje na aktywację. Aktywuj je, aby kontynuować.")


def _to_public_dto(
    model: ZgloszenieModel, email: str | None
) -> ZgloszeniePubliczneDto:
    komentarze = [h.komentarz_publiczny for h in model.historia_zmian if h.komentarz_publiczny]
    return ZgloszeniePubliczneDto(
        numerReferencyjny=model.numer_referencyjny,
        tytul=model.tytul,
        opis=model.opis,
        dataUtworzenia=model.data_utworzenia,
        aktualnyStatus=get_current_status(model.historia_zmian),
        lokalizacja=LokalizacjaDto(
            szerokoscGeograficzna=model.szerokosc_geograficzna,
            dlugoscGeograficzna=model.dlugosc_geograficzna,
            adresTekstowy=model.adres_tekstowy,
            promienMetrow=model.promien_metrow,
        ),
        kategoria=to_kategoria_dto(model.kategoria),
        zdjecia=[z.sciezka_pliku for z in model.zdjecia],
        jednostkaNazwa=(
            model.przypisana_jednostka.nazwa_jednostki
            if model.przypisana_jednostka
            else None
        ),
        wagaWiarygodnosci=calculate_credibility_weight(
            model.kategoria.punkty_bazowe_priorytetu,
            model.autor.poziom_weryfikacji,
            model.poparcia,
        ),
        liczbaPoparc=len(model.poparcia),
        ostatniKomentarz=komentarze[-1] if komentarze else None,
        czyMoje=model.autor_email == email,
        czyPoparte=any(p.mieszkaniec_email == email for p in model.poparcia),
    )


def list_public_reports(
    db: Session,
    email: str | None,
    kategoria_kod: str | None = None,
    obszar_mapy: ObszarMapy | None = None,
) -> list[ZgloszeniePubliczneDto]:
    """Pobierz zgłoszenia o statusie publicznym (diagram „Przeglądanie publicznych
    zgłoszeń”, piny kategoriaFiltra i obszarMapy), z zanonimizowanym autorem."""
    stmt = _report_query().order_by(ZgloszenieModel.data_utworzenia.desc())
    if kategoria_kod:
        stmt = stmt.where(ZgloszenieModel.kategoria_kod == kategoria_kod)
    if obszar_mapy is not None:
        stmt = stmt.where(
            ZgloszenieModel.szerokosc_geograficzna.between(
                obszar_mapy.min_lat, obszar_mapy.max_lat
            ),
            ZgloszenieModel.dlugosc_geograficzna.between(
                obszar_mapy.min_lon, obszar_mapy.max_lon
            ),
        )
    models = db.scalars(stmt).unique().all()
    return [
        _to_public_dto(m, email)
        for m in models
        if get_current_status(m.historia_zmian) in PUBLIC_STATUSES
    ]


def get_public_report(
    db: Session, email: str | None, numer: str
) -> ZgloszenieSzczegolyDto:
    model = _fetch_report_or_404(db, numer)
    if get_current_status(model.historia_zmian) not in PUBLIC_STATUSES:
        raise NotFoundError(f"Nie znaleziono zgłoszenia o numerze {numer}.")
    return ZgloszenieSzczegolyDto(
        **_to_public_dto(model, email).model_dump(),
        historiaZmian=[
            WpisPublicznyDto(
                dataZmiany=h.data_zmiany,
                status=h.status,  # type: ignore[arg-type]
                komentarzPubliczny=h.komentarz_publiczny,
            )
            for h in model.historia_zmian
        ],
    )


def find_similar(
    db: Session, email: str | None, kategoria_kod: str, lat: float, lon: float
) -> list[PodobneZgloszenieDto]:
    """Aktywne zgłoszenia tej samej kategorii w promieniu 150 m (RB-05, REQ001 AC-09).

    Niezweryfikowane (NOWE) też są podpowiadane, ale tylko z tytułem i adresem
    i bez możliwości poparcia (RB-07).
    """
    mieszkaniec = get_resident(db, email)
    models = db.scalars(
        _report_query().where(ZgloszenieModel.kategoria_kod == kategoria_kod)
    ).unique().all()

    podobne: list[PodobneZgloszenieDto] = []
    for model in models:
        status = get_current_status(model.historia_zmian)
        if status in CLOSED_STATUSES:
            continue
        odleglosc = haversine_distance_meters(
            lat, lon, model.szerokosc_geograficzna, model.dlugosc_geograficzna
        )
        if odleglosc > SIMILAR_RADIUS_METERS:
            continue
        moje = model.autor_email == mieszkaniec.email
        poparte = any(p.mieszkaniec_email == mieszkaniec.email for p in model.poparcia)
        podobne.append(
            PodobneZgloszenieDto(
                numerReferencyjny=model.numer_referencyjny,
                tytul=model.tytul,
                adresTekstowy=model.adres_tekstowy,
                aktualnyStatus=status,
                odlegloscMetry=round(odleglosc),
                liczbaPoparc=len(model.poparcia),
                czyMoje=moje,
                czyPoparte=poparte,
                mozliwePoparcie=(
                    status in PUBLIC_STATUSES
                    and mieszkaniec.status_konta == "AKTYWNE"
                    and not moje
                    and not poparte
                ),
            )
        )
    return sorted(podobne, key=lambda p: p.odlegloscMetry)


def support_report(db: Session, email: str | None, numer: str) -> ZgloszeniePubliczneDto:
    mieszkaniec = get_resident(db, email)
    _ensure_active(mieszkaniec)
    zgloszenie = _fetch_report_or_404(db, numer)
    if get_current_status(zgloszenie.historia_zmian) not in PUBLIC_STATUSES:
        raise NotFoundError(f"Nie znaleziono zgłoszenia o numerze {numer}.")

    # RB-07
    if zgloszenie.autor_email == mieszkaniec.email:
        raise ForbiddenError("Nie można poprzeć własnego zgłoszenia.")
    if any(p.mieszkaniec_email == mieszkaniec.email for p in zgloszenie.poparcia):
        raise ForbiddenError("To zgłoszenie zostało już przez Ciebie poparte.")

    zgloszenie.poparcia.append(
        PoparcieZgloszeniaModel(
            mieszkaniec_email=mieszkaniec.email,
            data_poparcia=_now_iso(),
            waga_glosu=get_support_weight(mieszkaniec.poziom_weryfikacji),
        )
    )
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ForbiddenError("To zgłoszenie zostało już przez Ciebie poparte.") from None
    db.expire_all()
    return _to_public_dto(_fetch_report_or_404(db, numer), mieszkaniec.email)


def _now_iso() -> str:
    return datetime.now(UTC).isoformat().replace("+00:00", "Z")


def _count_last_day(db: Session, email: str) -> int:
    since = datetime.now(UTC) - timedelta(hours=24)
    daty = db.scalars(
        select(ZgloszenieModel.data_utworzenia).where(ZgloszenieModel.autor_email == email)
    ).all()
    return sum(1 for d in daty if parse_iso_datetime(d) > since)


def _next_number(db: Session) -> str:
    numery = db.scalars(select(ZgloszenieModel.numer_referencyjny)).all()
    ostatni = max((int(n.rsplit("-", 1)[1]) for n in numery), default=0)
    return f"ZGL-{datetime.now(UTC).year}-{ostatni + 1:06d}"


def create_report(
    db: Session, email: str | None, request: NoweZgloszenieRequest
) -> NoweZgloszenieDto:
    mieszkaniec = get_resident(db, email)
    _ensure_active(mieszkaniec)

    # Diagram: po kliknięciu „Wyślij” najpierw dzienny limit (RB-01, REQ001 AC-07)...
    limit = DAILY_LIMITS[mieszkaniec.poziom_weryfikacji]
    if _count_last_day(db, mieszkaniec.email) >= limit:
        raise DomainValidationError(
            f"Przekroczono dzienny limit zgłoszeń ({limit} na dobę)."
        )

    # ...potem weryfikacja danych na serwerze (REQ001 AC-01, AC-04).
    errors: dict[str, str] = {}
    tytul = request.tytul.strip()
    opis = request.opis.strip()
    if not tytul:
        errors["tytul"] = "Podaj tytuł zgłoszenia"
    if len(opis) < MIN_DESCRIPTION_LENGTH:
        errors["opis"] = f"Opis musi mieć min. {MIN_DESCRIPTION_LENGTH} znaków"
    kategoria = db.get(KategoriaUsterkiModel, request.kategoriaKod)
    if kategoria is None or not kategoria.czy_aktywna:
        errors["kategoriaKod"] = "Wybrana kategoria nie istnieje lub jest nieaktywna"
    if errors:
        raise DomainValidationError(" ".join(errors.values()), errors)

    zdjecia = decode_photos(request.zdjecia)

    now_iso = _now_iso()
    waga = calculate_credibility_weight(
        kategoria.punkty_bazowe_priorytetu, mieszkaniec.poziom_weryfikacji, []
    )
    saved_paths: list[str] = []
    with _CREATE_LOCK:
        try:
            zgloszenie = ZgloszenieModel(
                numer_referencyjny=_next_number(db),
                tytul=tytul,
                opis=opis,
                data_utworzenia=now_iso,
                priorytet=suggest_priority(waga, kategoria.czy_zagrozenie_bezpieczenstwa),
                autor_email=mieszkaniec.email,
                kategoria_kod=kategoria.kod_kategorii,
                szerokosc_geograficzna=request.szerokoscGeograficzna,
                dlugosc_geograficzna=request.dlugoscGeograficzna,
                adres_tekstowy=(request.adresTekstowy or "").strip()[:300] or None,
                promien_metrow=request.promienMetrow,
            )
            # RB-09: pierwszy wpis NOWE, bez operatora i bez powiadomienia
            zgloszenie.historia_zmian.append(
                WpisHistoriiStatusuModel(data_zmiany=now_iso, status="NOWE")
            )
            for content, mime, extension in zdjecia:
                path = save_photo(content, extension)
                saved_paths.append(path)
                zgloszenie.zdjecia.append(
                    ZdjecieZgloszeniaModel(
                        sciezka_pliku=path,
                        rozmiar_bajty=len(content),
                        format_pliku=mime,
                        data_dodania=now_iso,
                        opis_alternatywny=tytul,
                    )
                )
            db.add(zgloszenie)
            db.commit()
        except Exception:
            db.rollback()
            for path in saved_paths:
                delete_photo(path)
            raise
    return NoweZgloszenieDto(numerReferencyjny=zgloszenie.numer_referencyjny)
