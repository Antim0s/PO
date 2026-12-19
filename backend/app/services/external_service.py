from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.domain.credibility import is_komunikat_active
from app.domain.geo import haversine_distance_meters
from app.exceptions import NotFoundError
from app.models.external import (
    KomunikatZewnetrznyModel,
    ZrodloZewnetrzneModel,
)
from app.models.reports import ZgloszenieModel
from app.schemas.external import (
    KandydatKomunikatDto,
    KomunikatZewnetrznyDto,
    ZrodloZewnetrzneDto,
)
from app.services.mappers import to_komunikat_dto, to_zrodlo_dto


def list_zrodla(db: Session) -> list[ZrodloZewnetrzneDto]:
    rows = db.scalars(
        select(ZrodloZewnetrzneModel).order_by(ZrodloZewnetrzneModel.nazwa_dostawcy)
    ).all()
    return [to_zrodlo_dto(row) for row in rows]


def list_komunikaty_zewnetrzne(db: Session) -> list[KomunikatZewnetrznyDto]:
    now = datetime.now(UTC)
    rows = db.scalars(
        select(KomunikatZewnetrznyModel).order_by(
            KomunikatZewnetrznyModel.data_rozpoczecia.desc()
        )
    ).all()
    return [to_komunikat_dto(row, now) for row in rows]


def find_komunikaty_w_zasiegu(
    db: Session,
    numer: str,
) -> list[KandydatKomunikatDto]:
    zgloszenie = db.scalar(
        select(ZgloszenieModel)
        .options(joinedload(ZgloszenieModel.kategoria))
        .where(ZgloszenieModel.numer_referencyjny == numer)
    )
    if zgloszenie is None:
        raise NotFoundError(f"Nie znaleziono zgłoszenia o numerze {numer}.")

    now = datetime.now(UTC)
    komunikaty = db.scalars(select(KomunikatZewnetrznyModel)).all()

    kandydaci: list[KandydatKomunikatDto] = []
    for komunikat in komunikaty:
        if not is_komunikat_active(komunikat, now):
            continue

        distance = haversine_distance_meters(
            zgloszenie.szerokosc_geograficzna,
            zgloszenie.dlugosc_geograficzna,
            komunikat.szerokosc_geograficzna,
            komunikat.dlugosc_geograficzna,
        )
        # REQ009 AC-02 / RB-13: tylko komunikaty o rodzaju mediów zgodnym z kategorią
        if (
            distance <= komunikat.promien_metrow
            and zgloszenie.kategoria.powiazany_rodzaj_mediow == komunikat.rodzaj_mediow
        ):
            zgodny = (
                zgloszenie.kategoria.powiazany_rodzaj_mediow is not None
                and zgloszenie.kategoria.powiazany_rodzaj_mediow
                == komunikat.rodzaj_mediow
            )
            kandydaci.append(
                KandydatKomunikatDto(
                    komunikat=to_komunikat_dto(komunikat, now),
                    odlegloscMetry=round(distance, 2),
                    zgodnyRodzajMediow=zgodny,
                )
            )

    kandydaci.sort(
        key=lambda item: (not item.zgodnyRodzajMediow, item.odlegloscMetry)
    )
    return kandydaci