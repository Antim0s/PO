from __future__ import annotations

from collections.abc import Iterator

from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.exceptions import ForbiddenError
from app.models.accounts import PracownikObslugiModel
from app.schemas.common import AktorDto


def get_db() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_actor(
    x_actor_email: str | None = Header(default=None, alias="X-Actor-Email"),
    db: Session = Depends(get_db),
) -> AktorDto | None:
    """Logowanie mockowe: front wysyła tylko e-mail wybranego pracownika.

    Rola i jednostka macierzysta są zawsze brane z bazy (RB-04), więc nie da się
    ich podrobić nagłówkiem.
    """
    if not x_actor_email:
        return None

    pracownik = db.get(PracownikObslugiModel, x_actor_email.strip())
    if pracownik is None or pracownik.status_konta != "AKTYWNE":
        raise ForbiddenError("Nieznane lub nieaktywne konto pracownika.")

    return AktorDto(
        email=pracownik.email,
        funkcja=pracownik.funkcja,  # type: ignore[arg-type]
        jednostkaSkrot=pracownik.jednostka_macierzysta_skrot,
    )


def require_staff(aktor: AktorDto | None = Depends(get_current_actor)) -> AktorDto:
    if aktor is None or aktor.funkcja not in ("DYSPOZYTOR", "PRZEDSTAWICIEL_SLUZB"):
        raise ForbiddenError("Dostęp tylko dla dyspozytora lub przedstawiciela służb.")
    return aktor


def require_dispatcher(aktor: AktorDto = Depends(require_staff)) -> AktorDto:
    if aktor.funkcja != "DYSPOZYTOR":
        raise ForbiddenError("Dostęp tylko dla dyspozytora.")
    return aktor
