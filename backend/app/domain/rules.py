from __future__ import annotations

from app.domain.credibility import get_current_status
from app.exceptions import DomainValidationError, ForbiddenError
from app.models.dictionaries import JednostkaOdpowiedzialnaModel
from app.models.reports import ZgloszenieModel
from app.schemas.common import AktorDto, StatusZgloszenia
from app.schemas.reports import ZmianaStatusuRequest

SERVICE_TRANSITIONS: dict[StatusZgloszenia, tuple[StatusZgloszenia, ...]] = {
    "PRZYJETE_DO_REALIZACJI": ("W_TRAKCIE_NAPRAWY",),
    "W_TRAKCIE_NAPRAWY": ("ROZWIAZANE",),
}

UNIT_REQUIRED_STATUSES: set[StatusZgloszenia] = {
    "PRZYJETE_DO_REALIZACJI",
    "W_TRAKCIE_NAPRAWY",
    "ROZWIAZANE",
}


MIN_CLOSING_COMMENT_LENGTH = 15  # RB-11
CLOSED_STATUSES: set[StatusZgloszenia] = {"ROZWIAZANE", "ODRZUCONE", "DUPLIKAT"}


def ensure_can_modify_report(
    aktor: AktorDto | None,
    zgloszenie: ZgloszenieModel,
) -> AktorDto:
    if aktor is None:
        raise ForbiddenError("Wymagane jest wskazanie aktywnego pracownika.")

    if get_current_status(zgloszenie.historia_zmian) == "DUPLIKAT":
        raise ForbiddenError(
            "Zgłoszenie oznaczone jako duplikat znajduje się w trybie tylko do odczytu."
        )

    return aktor


def check_uprawnienia_zmiany(
    aktor: AktorDto | None,
    zgloszenie: ZgloszenieModel,
    nowy_status: StatusZgloszenia,
) -> AktorDto:
    verified_actor = ensure_can_modify_report(aktor, zgloszenie)
    aktualny_status = get_current_status(zgloszenie.historia_zmian)

    if verified_actor.funkcja == "PRZEDSTAWICIEL_SLUZB":
        if (
            not verified_actor.jednostkaSkrot
            or zgloszenie.przypisana_jednostka_skrot != verified_actor.jednostkaSkrot
        ):
            raise ForbiddenError(
                "Brak uprawnień do obsługi zgłoszenia przypisanego do innej jednostki."
            )

        allowed_targets = SERVICE_TRANSITIONS.get(aktualny_status, ())
        if nowy_status not in allowed_targets:
            raise ForbiddenError(
                "Niedozwolone przejście statusu dla przedstawiciela służb."
            )

    return verified_actor


def validate_zmiana_statusu(
    aktor: AktorDto,
    zgloszenie: ZgloszenieModel,
    request: ZmianaStatusuRequest,
    jednostka: JednostkaOdpowiedzialnaModel | None,
    target_zgloszenie: ZgloszenieModel | None,
) -> None:
    field_errors: dict[str, str] = {}
    aktualny_status = get_current_status(zgloszenie.historia_zmian)
    nowy_status = request.nowyStatus

    if nowy_status == aktualny_status:
        field_errors["nowyStatus"] = "Nowy status musi różnić się od obecnego"

    if nowy_status in UNIT_REQUIRED_STATUSES:
        if aktor.funkcja == "DYSPOZYTOR":
            if not (request.jednostkaSkrot and request.jednostkaSkrot.strip()):
                field_errors["jednostkaSkrot"] = "Wskaż jednostkę odpowiedzialną"
            elif jednostka is None or not jednostka.czy_aktywna:
                field_errors["jednostkaSkrot"] = (
                    "Wybrana jednostka nie istnieje lub jest nieaktywna"
                )
        else:
            effective_unit = (
                request.jednostkaSkrot or zgloszenie.przypisana_jednostka_skrot
            )
            if not effective_unit or jednostka is None or not jednostka.czy_aktywna:
                field_errors["jednostkaSkrot"] = "Wskaż jednostkę odpowiedzialną"

    if request.czySpam and nowy_status != "ODRZUCONE":
        field_errors["czySpam"] = "Jako spam można oznaczyć tylko odrzucenie"

    if (
        request.priorytet is not None
        and request.priorytet != zgloszenie.priorytet
        and aktor.funkcja != "DYSPOZYTOR"
    ):
        field_errors["priorytet"] = "Priorytet może zmienić tylko dyspozytor"

    if nowy_status in ("ODRZUCONE", "ROZWIAZANE"):
        komentarz = (request.komentarzPubliczny or "").strip()
        if len(komentarz) < MIN_CLOSING_COMMENT_LENGTH:
            field_errors["komentarzPubliczny"] = (
                f"Uzasadnienie (komentarz publiczny) musi mieć co najmniej "
                f"{MIN_CLOSING_COMMENT_LENGTH} znaków"
            )

    if nowy_status == "DUPLIKAT":
        glowne_numer = (request.zgloszenieGlowneNumer or "").strip()
        if zgloszenie.duplikaty:
            field_errors["zgloszenieGlowneNumer"] = (
                "To zgłoszenie ma już przypięte duplikaty, więc samo nie może być duplikatem"
            )
        elif not glowne_numer:
            field_errors["zgloszenieGlowneNumer"] = "Wskaż zgłoszenie główne"
        elif glowne_numer == zgloszenie.numer_referencyjny:
            field_errors["zgloszenieGlowneNumer"] = (
                "Zgłoszenie nie może być duplikatem samego siebie"
            )
        elif target_zgloszenie is None:
            field_errors["zgloszenieGlowneNumer"] = (
                "Wskazane zgłoszenie główne nie istnieje"
            )
        elif get_current_status(target_zgloszenie.historia_zmian) == "DUPLIKAT":
            field_errors["zgloszenieGlowneNumer"] = (
                "Zgłoszenie główne nie może mieć statusu Duplikat"
            )

    if field_errors:
        raise DomainValidationError(
            message="Formularz zmiany statusu zawiera błędy walidacji.",
            field_errors=field_errors,
        )