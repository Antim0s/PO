from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.domain.credibility import (
    count_rejected_as_spam,
    get_current_status,
    is_komunikat_active,
)
from app.domain.geo import haversine_distance_meters
from app.domain.rules import (
    CLOSED_STATUSES,
    UNIT_REQUIRED_STATUSES,
    check_uprawnienia_zmiany,
    ensure_can_modify_report,
    validate_zmiana_statusu,
)
from app.exceptions import (
    DomainValidationError,
    ForbiddenError,
    NotFoundError,
)
from app.models.dictionaries import JednostkaOdpowiedzialnaModel
from app.models.external import KomunikatZewnetrznyModel
from app.models.reports import WpisHistoriiStatusuModel, ZgloszenieModel
from app.schemas.common import AktorDto, PriorytetZgloszenia, StatusZgloszenia
from app.schemas.reports import ZgloszenieDto, ZmianaStatusuRequest
from app.services.mappers import to_zgloszenie_dto
from app.services.notifications import notify_report_change


SPAM_BLOCK_THRESHOLD = 3


def _report_query():
    return select(ZgloszenieModel).options(
        joinedload(ZgloszenieModel.autor),
        joinedload(ZgloszenieModel.kategoria),
        joinedload(ZgloszenieModel.przypisana_jednostka),
        joinedload(ZgloszenieModel.powiazany_komunikat),
        joinedload(ZgloszenieModel.duplikaty),
        joinedload(ZgloszenieModel.zdjecia),
        joinedload(ZgloszenieModel.poparcia),
        joinedload(ZgloszenieModel.historia_zmian),
    )


def _fetch_report_or_404(db: Session, numer: str) -> ZgloszenieModel:
    model = db.scalars(
        _report_query().where(ZgloszenieModel.numer_referencyjny == numer)
    ).unique().one_or_none()
    if model is None:
        raise NotFoundError(f"Nie znaleziono zgłoszenia o numerze {numer}.")
    return model


def _now_iso() -> str:
    return datetime.now(UTC).isoformat().replace("+00:00", "Z")


def list_zgloszenia(
    db: Session,
    statusy: list[StatusZgloszenia] | None = None,
    jednostka_skrot: str | None = None,
    priorytety: list[PriorytetZgloszenia] | None = None,
    kategoria_kod: str | None = None,
    q: str | None = None,
    aktor: AktorDto | None = None,
) -> list[ZgloszenieDto]:
    if aktor is not None and aktor.funkcja == "PRZEDSTAWICIEL_SLUZB":
        if not aktor.jednostkaSkrot:
            return []
        effective_unit: str | None = aktor.jednostkaSkrot
    else:
        effective_unit = jednostka_skrot

    stmt = _report_query()
    if effective_unit:
        stmt = stmt.where(
            ZgloszenieModel.przypisana_jednostka_skrot == effective_unit
        )
    if priorytety:
        stmt = stmt.where(ZgloszenieModel.priorytet.in_(priorytety))
    if kategoria_kod:
        stmt = stmt.where(ZgloszenieModel.kategoria_kod == kategoria_kod)

    models = db.scalars(stmt).unique().all()
    now = datetime.now(UTC)
    query_text = q.strip().lower() if q else ""

    results: list[ZgloszenieDto] = []
    for model in models:
        current_status = get_current_status(model.historia_zmian)
        if statusy and current_status not in statusy:
            continue

        if query_text:
            haystack = " ".join(
                filter(
                    None,
                    [
                        model.numer_referencyjny,
                        model.tytul,
                        model.opis,
                        model.adres_tekstowy or "",
                    ],
                )
            ).lower()
            if query_text not in haystack:
                continue

        results.append(to_zgloszenie_dto(model, now))

    return results


def get_zgloszenie(
    db: Session, numer: str, aktor: AktorDto | None = None
) -> ZgloszenieDto:
    model = _fetch_report_or_404(db, numer)
    # REQ005 AC-01: przedstawiciel służb widzi tylko zgłoszenia swojej jednostki
    if (
        aktor is not None
        and aktor.funkcja == "PRZEDSTAWICIEL_SLUZB"
        and model.przypisana_jednostka_skrot != aktor.jednostkaSkrot
    ):
        raise NotFoundError(f"Nie znaleziono zgłoszenia o numerze {numer}.")
    return to_zgloszenie_dto(model, datetime.now(UTC))


def change_status(
    db: Session,
    aktor: AktorDto | None,
    numer: str,
    request: ZmianaStatusuRequest,
) -> ZgloszenieDto:
    zgloszenie = _fetch_report_or_404(db, numer)
    verified_actor = check_uprawnienia_zmiany(aktor, zgloszenie, request.nowyStatus)

    unit_code = (
        request.jednostkaSkrot.strip()
        if request.jednostkaSkrot and request.jednostkaSkrot.strip()
        else zgloszenie.przypisana_jednostka_skrot
    )
    jednostka = (
        db.get(JednostkaOdpowiedzialnaModel, unit_code) if unit_code else None
    )

    target_numer = (request.zgloszenieGlowneNumer or "").strip()
    target_zgloszenie = (
        _fetch_report_or_404_optional(db, target_numer) if target_numer else None
    )

    validate_zmiana_statusu(
        aktor=verified_actor,
        zgloszenie=zgloszenie,
        request=request,
        jednostka=jednostka,
        target_zgloszenie=target_zgloszenie,
    )

    now_iso = _now_iso()

    komentarz_pub = (
        request.komentarzPubliczny.strip()
        if request.komentarzPubliczny and request.komentarzPubliczny.strip()
        else None
    )
    notatka_wew = (
        request.notatkaWewnetrzna.strip()
        if request.notatkaWewnetrzna and request.notatkaWewnetrzna.strip()
        else None
    )

    if request.nowyStatus in UNIT_REQUIRED_STATUSES and unit_code:
        previous_unit = zgloszenie.przypisana_jednostka_skrot
        zgloszenie.przypisana_jednostka_skrot = unit_code
        if previous_unit != unit_code:
            auto_note = f"[AUTO] Przypisano jednostkę: {unit_code}"
            notatka_wew = (
                f"{auto_note}\n{notatka_wew}" if notatka_wew else auto_note
            )

    # REQ004 AC-05: dyspozytor może zmienić sugerowany priorytet
    if request.priorytet is not None and request.priorytet != zgloszenie.priorytet:
        note = f"[AUTO] Zmiana priorytetu: {zgloszenie.priorytet} -> {request.priorytet}"
        notatka_wew = f"{note}\n{notatka_wew}" if notatka_wew else note
        zgloszenie.priorytet = request.priorytet

    if request.nowyStatus == "DUPLIKAT" and target_zgloszenie is not None:
        zgloszenie.zgloszenie_glowne_numer = target_zgloszenie.numer_referencyjny

    poprzedni_status = get_current_status(zgloszenie.historia_zmian)
    zgloszenie.historia_zmian.append(
        WpisHistoriiStatusuModel(
            zgloszenie_numer=zgloszenie.numer_referencyjny,
            data_zmiany=now_iso,
            status=request.nowyStatus,
            komentarz_publiczny=komentarz_pub,
            notatka_wewnetrzna=notatka_wew,
            operator_zmiany_email=verified_actor.email,
            czy_odrzucone_jako_spam=request.czySpam,
        )
    )
    notify_report_change(
        db, zgloszenie, poprzedni_status, request.nowyStatus, komentarz_pub, now_iso
    )
    if request.czySpam:
        _block_spammer_if_needed(zgloszenie)

    db.commit()
    db.expire_all()
    return get_zgloszenie(db, numer)


def _block_spammer_if_needed(zgloszenie: ZgloszenieModel) -> None:
    """RB-03: 3 odrzucenia za spam blokują konto o poziomie EMAIL_PODSTAWOWY."""
    autor = zgloszenie.autor
    if (
        autor.poziom_weryfikacji == "EMAIL_PODSTAWOWY"
        and autor.status_konta == "AKTYWNE"
        and count_rejected_as_spam(autor.zgloszenia) >= SPAM_BLOCK_THRESHOLD
    ):
        autor.status_konta = "ZABLOKOWANE"


def link_komunikat(
    db: Session,
    aktor: AktorDto | None,
    numer: str,
    id_zewnetrzne_dostawcy: str,
) -> ZgloszenieDto:
    zgloszenie = _fetch_report_or_404(db, numer)
    verified_actor = ensure_can_modify_report(aktor, zgloszenie)

    if verified_actor.funkcja != "DYSPOZYTOR":
        raise ForbiddenError(
            "Tylko dyspozytor może powiązać zgłoszenie z komunikatem zewnętrznym."
        )

    komunikat = db.get(KomunikatZewnetrznyModel, id_zewnetrzne_dostawcy)
    if komunikat is None:
        raise NotFoundError(
            f"Nie znaleziono komunikatu zewnętrznego {id_zewnetrzne_dostawcy}."
        )

    current_status = get_current_status(zgloszenie.historia_zmian)
    if current_status in CLOSED_STATUSES:
        raise DomainValidationError(
            message="Zamkniętego zgłoszenia nie można powiązać z komunikatem.",
            field_errors={"idZewnetrzneDostawcy": "Zgłoszenie jest już zamknięte"},
        )

    now = datetime.now(UTC)
    if not is_komunikat_active(komunikat, now):
        raise DomainValidationError(
            message="Wybrany komunikat zewnętrzny nie jest obecnie aktywny.",
            field_errors={"idZewnetrzneDostawcy": "Komunikat nie jest aktywny"},
        )

    if zgloszenie.kategoria.powiazany_rodzaj_mediow != komunikat.rodzaj_mediow:
        raise DomainValidationError(
            message="Rodzaj mediów komunikatu nie pasuje do kategorii zgłoszenia.",
            field_errors={"idZewnetrzneDostawcy": "Niezgodny rodzaj mediów"},
        )

    distance = haversine_distance_meters(
        zgloszenie.szerokosc_geograficzna,
        zgloszenie.dlugosc_geograficzna,
        komunikat.szerokosc_geograficzna,
        komunikat.dlugosc_geograficzna,
    )
    if distance > komunikat.promien_metrow:
        raise DomainValidationError(
            message="Lokalizacja zgłoszenia znajduje się poza zasięgiem komunikatu.",
            field_errors={
                "idZewnetrzneDostawcy": "Zgłoszenie poza zasięgiem komunikatu"
            },
        )

    now_iso = now.isoformat().replace("+00:00", "Z")
    zgloszenie.powiazany_komunikat_id = komunikat.id_zewnetrzne_dostawcy

    if komunikat.typ_komunikatu == "PLANOWANE_WYLACZENIE":
        # RB-13: to nie jest usterka dla brygady miejskiej, więc zamykamy zgłoszenie
        zgloszenie.flaga_kolizji_z_planowanym_wylaczeniem = True
        nowy_status = "ODRZUCONE"
        komentarz = (
            f"Zamknięto: trwają planowane prace operatora "
            f"{komunikat.dostawca}: {komunikat.tytul}."
        )
        notatka = f"[AUTO] Planowane wyłączenie {komunikat.id_zewnetrzne_dostawcy}"
    else:
        zgloszenie.flaga_kolizji_z_planowanym_wylaczeniem = False
        nowy_status = current_status
        komentarz = (
            f"Trwa awaria po stronie operatora {komunikat.dostawca}: {komunikat.tytul}."
        )
        notatka = f"[AUTO] Powiązano z awarią {komunikat.id_zewnetrzne_dostawcy}"

    zgloszenie.historia_zmian.append(
        WpisHistoriiStatusuModel(
            zgloszenie_numer=zgloszenie.numer_referencyjny,
            data_zmiany=now_iso,
            status=nowy_status,
            komentarz_publiczny=komentarz,
            notatka_wewnetrzna=notatka,
            operator_zmiany_email=verified_actor.email,
        )
    )
    notify_report_change(
        db, zgloszenie, current_status, nowy_status, komentarz, now_iso
    )

    db.commit()
    db.expire_all()
    return get_zgloszenie(db, numer)


def _fetch_report_or_404_optional(
    db: Session,
    numer: str,
) -> ZgloszenieModel | None:
    return db.scalars(
        _report_query().where(ZgloszenieModel.numer_referencyjny == numer)
    ).unique().one_or_none()