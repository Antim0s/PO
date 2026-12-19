from __future__ import annotations

from app.schemas.common import (
    CamelDto,
    IsoDateTime,
    LokalizacjaDto,
    RodzajMediow,
    StatusZrodlaZewnetrznego,
    TypKomunikatuZewnetrznego,
)


class ZrodloZewnetrzneDto(CamelDto):
    nazwaDostawcy: str
    adresEndpointu: str
    dataOstatniejUdanejSynchronizacji: IsoDateTime
    obslugiwaneMedium: RodzajMediow
    statusPolaczenia: StatusZrodlaZewnetrznego


class KomunikatZewnetrznyDto(CamelDto):
    idZewnetrzneDostawcy: str
    dostawca: str
    tytul: str
    trescKomunikatu: str
    dataRozpoczecia: IsoDateTime
    planowanaDataZakonczenia: IsoDateTime | None = None
    dataPobrania: IsoDateTime
    typKomunikatu: TypKomunikatuZewnetrznego
    rodzajMediow: RodzajMediow
    obszarObowiazywania: LokalizacjaDto
    promienMetrow: int
    czyAktywny: bool


class KandydatKomunikatDto(CamelDto):
    komunikat: KomunikatZewnetrznyDto
    odlegloscMetry: float
    zgodnyRodzajMediow: bool