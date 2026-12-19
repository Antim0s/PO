from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.external import (
    KomunikatZewnetrznyDto,
    ZrodloZewnetrzneDto,
)
from app.services import external_service

router = APIRouter(tags=["integracje-zewnetrzne"])


@router.get("/zrodla", response_model=list[ZrodloZewnetrzneDto])
def list_zrodla(db: Session = Depends(get_db)) -> list[ZrodloZewnetrzneDto]:
    return external_service.list_zrodla(db)


@router.get(
    "/komunikaty-zewnetrzne",
    response_model=list[KomunikatZewnetrznyDto],
)
def list_komunikaty_zewnetrzne(
    db: Session = Depends(get_db),
) -> list[KomunikatZewnetrznyDto]:
    return external_service.list_komunikaty_zewnetrzne(db)