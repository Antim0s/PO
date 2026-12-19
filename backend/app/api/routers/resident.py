from __future__ import annotations

from fastapi import APIRouter, Depends, Header, Query
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.exceptions import DomainValidationError
from app.schemas.resident import (
    KontoMieszkancaDto,
    NoweZgloszenieDto,
    NoweZgloszenieRequest,
    PodobneZgloszenieDto,
    ZgloszeniePubliczneDto,
    ZgloszenieSzczegolyDto,
)
from app.services import resident_service

router = APIRouter(tags=["mieszkaniec"])


def resident_email(
    x_actor_email: str | None = Header(default=None, alias="X-Actor-Email"),
) -> str | None:
    """Logowanie mockowe: front przesyła e-mail wybranego konta."""
    return x_actor_email.strip() if x_actor_email else None


@router.get("/mieszkancy", response_model=list[KontoMieszkancaDto])
def list_konta(db: Session = Depends(get_db)) -> list[KontoMieszkancaDto]:
    return resident_service.list_konta(db)


@router.get("/mieszkancy/me", response_model=KontoMieszkancaDto)
def moje_konto(
    email: str | None = Depends(resident_email),
    db: Session = Depends(get_db),
) -> KontoMieszkancaDto:
    """Aktualny status konta zalogowanego mieszkańca (REQ001 AC-06)."""
    return resident_service.get_konto(db, email)


@router.get("/publiczne/zgloszenia", response_model=list[ZgloszeniePubliczneDto])
def list_public(
    kategoriaKod: str | None = None,
    minLat: float | None = Query(default=None, ge=-90, le=90),
    maxLat: float | None = Query(default=None, ge=-90, le=90),
    minLon: float | None = Query(default=None, ge=-180, le=180),
    maxLon: float | None = Query(default=None, ge=-180, le=180),
    email: str | None = Depends(resident_email),
    db: Session = Depends(get_db),
) -> list[ZgloszeniePubliczneDto]:
    granice = (minLat, maxLat, minLon, maxLon)
    if all(v is None for v in granice):
        obszar = None
    elif any(v is None for v in granice):
        raise DomainValidationError(
            "Obszar mapy wymaga wszystkich granic: minLat, maxLat, minLon, maxLon."
        )
    else:
        obszar = resident_service.ObszarMapy(minLat, maxLat, minLon, maxLon)  # type: ignore[arg-type]
    return resident_service.list_public_reports(db, email, kategoriaKod, obszar)


@router.get(
    "/publiczne/zgloszenia/{numer}", response_model=ZgloszenieSzczegolyDto
)
def public_details(
    numer: str,
    email: str | None = Depends(resident_email),
    db: Session = Depends(get_db),
) -> ZgloszenieSzczegolyDto:
    return resident_service.get_public_report(db, email, numer)


@router.get("/publiczne/podobne", response_model=list[PodobneZgloszenieDto])
def similar(
    kategoriaKod: str,
    lat: float,
    lon: float,
    email: str | None = Depends(resident_email),
    db: Session = Depends(get_db),
) -> list[PodobneZgloszenieDto]:
    return resident_service.find_similar(db, email, kategoriaKod, lat, lon)


@router.post(
    "/publiczne/zgloszenia/{numer}/poparcie",
    response_model=ZgloszeniePubliczneDto,
)
def support(
    numer: str,
    email: str | None = Depends(resident_email),
    db: Session = Depends(get_db),
) -> ZgloszeniePubliczneDto:
    return resident_service.support_report(db, email, numer)


@router.post("/publiczne/zgloszenia", response_model=NoweZgloszenieDto, status_code=201)
def create(
    request: NoweZgloszenieRequest,
    email: str | None = Depends(resident_email),
    db: Session = Depends(get_db),
) -> NoweZgloszenieDto:
    return resident_service.create_report(db, email, request)
