from __future__ import annotations

from datetime import UTC, datetime
from typing import Sequence

from app.models.external import KomunikatZewnetrznyModel
from app.models.reports import PoparcieZgloszeniaModel, WpisHistoriiStatusuModel
from app.schemas.common import (
    PoziomWeryfikacji,
    PriorytetZgloszenia,
    StatusZgloszenia,
)

# RB-08: punkty autora; RB-07: waga pojedynczego głosu poparcia
AUTHOR_WEIGHTS: dict[str, int] = {
    "ZEWNETRZNY_IDP_ZWERYFIKOWANY": 5,
    "EMAIL_PODSTAWOWY": 1,
}
SUPPORT_WEIGHTS: dict[str, int] = {
    "ZEWNETRZNY_IDP_ZWERYFIKOWANY": 3,
    "EMAIL_PODSTAWOWY": 1,
}


def get_support_weight(poziom: PoziomWeryfikacji | str) -> int:
    return SUPPORT_WEIGHTS.get(poziom, 1)


def calculate_credibility_weight(
    punkty_bazowe_kategorii: int,
    autor_poziom_weryfikacji: str,
    poparcia: Sequence[PoparcieZgloszeniaModel],
) -> int:
    author_weight = AUTHOR_WEIGHTS.get(autor_poziom_weryfikacji, 1)
    support_weight = sum(p.waga_glosu for p in poparcia)
    return punkty_bazowe_kategorii + author_weight + support_weight


def suggest_priority(waga: int, czy_zagrozenie: bool) -> PriorytetZgloszenia:
    """Zagrożenie bezpieczeństwa daje KRYTYCZNY (RB-08). Progi wagowe są założeniem."""
    if czy_zagrozenie:
        return "KRYTYCZNY"
    if waga >= 50:
        return "WYSOKI"
    if waga >= 15:
        return "STANDARDOWY"
    return "NISKI"


def get_current_status(
    historia_zmian: Sequence[WpisHistoriiStatusuModel],
) -> StatusZgloszenia:
    if not historia_zmian:
        return "NOWE"
    return historia_zmian[-1].status  # type: ignore[return-value]


def parse_iso_datetime(value: str) -> datetime:
    normalized = value.replace("Z", "+00:00")
    parsed = datetime.fromisoformat(normalized)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=UTC)
    return parsed.astimezone(UTC)


def is_komunikat_active(
    komunikat: KomunikatZewnetrznyModel,
    now: datetime | None = None,
) -> bool:
    reference = now or datetime.now(UTC)
    start = parse_iso_datetime(komunikat.data_rozpoczecia)
    if reference < start:
        return False

    if komunikat.planowana_data_zakonczenia:
        end = parse_iso_datetime(komunikat.planowana_data_zakonczenia)
        if reference > end:
            return False

    return True

def count_rejected_as_spam(zgloszenia_autora) -> int:
    """/licznikOdrzuconychSpam (RB-03): zgłoszenia zamknięte jako ODRZUCONE z powodu spamu."""
    licznik = 0
    for z in zgloszenia_autora:
        if z.historia_zmian:
            ostatni = z.historia_zmian[-1]
            if ostatni.status == "ODRZUCONE" and ostatni.czy_odrzucone_jako_spam:
                licznik += 1
    return licznik
