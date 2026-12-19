from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_db, require_dispatcher, require_staff
from app.schemas.common import AktorDto, PriorytetZgloszenia, StatusZgloszenia
from app.schemas.external import KandydatKomunikatDto
from app.schemas.reports import (
    PowiazKomunikatRequest,
    ZgloszenieDto,
    ZmianaStatusuRequest,
)
from app.services import external_service, reports_service

router = APIRouter(prefix="/zgloszenia", tags=["zgloszenia"])


@router.get("", response_model=list[ZgloszenieDto])
def list_zgloszenia(
    statusy: list[StatusZgloszenia] | None = Query(default=None),
    jednostkaSkrot: str | None = Query(default=None),
    priorytety: list[PriorytetZgloszenia] | None = Query(default=None),
    kategoriaKod: str | None = Query(default=None),
    q: str | None = Query(default=None),
    aktor: AktorDto = Depends(require_staff),
    db: Session = Depends(get_db),
) -> list[ZgloszenieDto]:
    return reports_service.list_zgloszenia(
        db=db,
        statusy=statusy,
        jednostka_skrot=jednostkaSkrot,
        priorytety=priorytety,
        kategoria_kod=kategoriaKod,
        q=q,
        aktor=aktor,
    )


@router.get("/{numer}", response_model=ZgloszenieDto)
def get_zgloszenie(
    numer: str,
    aktor: AktorDto = Depends(require_staff),
    db: Session = Depends(get_db),
) -> ZgloszenieDto:
    return reports_service.get_zgloszenie(db=db, numer=numer, aktor=aktor)


@router.post("/{numer}/status", response_model=ZgloszenieDto)
def change_status(
    numer: str,
    request: ZmianaStatusuRequest,
    aktor: AktorDto = Depends(require_staff),
    db: Session = Depends(get_db),
) -> ZgloszenieDto:
    return reports_service.change_status(
        db=db,
        aktor=aktor,
        numer=numer,
        request=request,
    )


@router.get(
    "/{numer}/komunikaty-w-zasiegu",
    response_model=list[KandydatKomunikatDto],
)
def find_komunikaty_w_zasiegu(
    numer: str,
    _aktor: AktorDto = Depends(require_dispatcher),
    db: Session = Depends(get_db),
) -> list[KandydatKomunikatDto]:
    return external_service.find_komunikaty_w_zasiegu(db=db, numer=numer)


@router.post("/{numer}/powiaz-komunikat", response_model=ZgloszenieDto)
def link_komunikat(
    numer: str,
    request: PowiazKomunikatRequest,
    aktor: AktorDto = Depends(require_dispatcher),
    db: Session = Depends(get_db),
) -> ZgloszenieDto:
    return reports_service.link_komunikat(
        db=db,
        aktor=aktor,
        numer=numer,
        id_zewnetrzne_dostawcy=request.idZewnetrzneDostawcy,
    )