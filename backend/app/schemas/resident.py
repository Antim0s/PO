"""DTO widoków mieszkańca. Publiczne DTO nie zawiera danych osobowych ani notatek."""
from __future__ import annotations

from pydantic import Field

from app.schemas.common import (
    CamelDto,
    IsoDateTime,
    LokalizacjaDto,
    PoziomWeryfikacji,
    StatusKonta,
    StatusZgloszenia,
)
from app.schemas.dictionaries import KategoriaUsterkiDto


class KontoMieszkancaDto(CamelDto):
    email: str
    poziomWeryfikacji: PoziomWeryfikacji
    statusKonta: StatusKonta


class ZgloszeniePubliczneDto(CamelDto):
    numerReferencyjny: str
    tytul: str
    opis: str
    dataUtworzenia: IsoDateTime
    aktualnyStatus: StatusZgloszenia
    lokalizacja: LokalizacjaDto
    kategoria: KategoriaUsterkiDto
    zdjecia: list[str]
    jednostkaNazwa: str | None = None
    wagaWiarygodnosci: int
    liczbaPoparc: int
    ostatniKomentarz: str | None = None
    czyMoje: bool
    czyPoparte: bool


class WpisPublicznyDto(CamelDto):
    dataZmiany: IsoDateTime
    status: StatusZgloszenia
    komentarzPubliczny: str | None = None


class ZgloszenieSzczegolyDto(ZgloszeniePubliczneDto):
    """Szczegóły z diagramu aktywności: zdjęcia, historia bez notatek, poparcia."""

    historiaZmian: list[WpisPublicznyDto]


class PodobneZgloszenieDto(CamelDto):
    numerReferencyjny: str
    tytul: str
    adresTekstowy: str | None = None
    aktualnyStatus: StatusZgloszenia
    odlegloscMetry: int
    liczbaPoparc: int
    czyMoje: bool
    czyPoparte: bool
    mozliwePoparcie: bool


class NoweZgloszenieRequest(CamelDto):
    tytul: str = Field(max_length=300)
    opis: str = Field(max_length=5000)
    kategoriaKod: str
    szerokoscGeograficzna: float = Field(ge=-90, le=90)
    dlugoscGeograficzna: float = Field(ge=-180, le=180)
    adresTekstowy: str | None = Field(default=None, max_length=300)
    promienMetrow: int | None = Field(default=None, gt=0, le=10_000)
    # każde zdjęcie jako data URL (data:image/jpeg;base64,...)
    zdjecia: list[str] = Field(default_factory=list)


class NoweZgloszenieDto(CamelDto):
    numerReferencyjny: str
