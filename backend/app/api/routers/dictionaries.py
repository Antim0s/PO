from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.models.accounts import PracownikObslugiModel
from app.models.dictionaries import (
    JednostkaOdpowiedzialnaModel,
    KategoriaUsterkiModel,
)
from app.schemas.dictionaries import (
    JednostkaOdpowiedzialnaDto,
    KategoriaUsterkiDto,
    PracownikObslugiDto,
)
from app.services.mappers import (
    to_jednostka_dto,
    to_kategoria_dto,
    to_pracownik_dto,
)

router = APIRouter(tags=["slowniki"])


@router.get("/kategorie", response_model=list[KategoriaUsterkiDto])
def list_kategorie(db: Session = Depends(get_db)) -> list[KategoriaUsterkiDto]:
    rows = db.scalars(
        select(KategoriaUsterkiModel).order_by(KategoriaUsterkiModel.nazwa)
    ).all()
    return [to_kategoria_dto(row) for row in rows]


@router.get("/jednostki", response_model=list[JednostkaOdpowiedzialnaDto])
def list_jednostki(
    db: Session = Depends(get_db),
) -> list[JednostkaOdpowiedzialnaDto]:
    rows = db.scalars(
        select(JednostkaOdpowiedzialnaModel).order_by(
            JednostkaOdpowiedzialnaModel.skrot_nazwy
        )
    ).all()
    return [to_jednostka_dto(row) for row in rows]


@router.get("/pracownicy", response_model=list[PracownikObslugiDto])
def list_pracownicy(
    db: Session = Depends(get_db),
) -> list[PracownikObslugiDto]:
    rows = db.scalars(
        select(PracownikObslugiModel).order_by(
            PracownikObslugiModel.wyswietlana_nazwa
        )
    ).all()
    return [to_pracownik_dto(row) for row in rows]