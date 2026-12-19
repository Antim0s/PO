from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict

IsoDateTime = str

RolaPracownika = Literal["DYSPOZYTOR", "PRZEDSTAWICIEL_SLUZB", "ADMINISTRATOR"]

StatusZgloszenia = Literal[
    "NOWE",
    "ZWERYFIKOWANE",
    "PRZYJETE_DO_REALIZACJI",
    "W_TRAKCIE_NAPRAWY",
    "ROZWIAZANE",
    "ODRZUCONE",
    "DUPLIKAT",
]

PriorytetZgloszenia = Literal["NISKI", "STANDARDOWY", "WYSOKI", "KRYTYCZNY"]

PoziomWeryfikacji = Literal["EMAIL_PODSTAWOWY", "ZEWNETRZNY_IDP_ZWERYFIKOWANY"]

TypKomunikatuZewnetrznego = Literal["PLANOWANE_WYLACZENIE", "AWARIA_SIECIOWA"]

RodzajMediow = Literal[
    "ENERGIA_ELEKTRYCZNA",
    "WODOCIAGI_I_KANALIZACJA",
    "CIEPLOWNICTWO",
    "OSWIETLENIE_ULICZNE",
    "INFRASTRUKTURA_DROGOWA",
    "INNE",
]

StatusZrodlaZewnetrznego = Literal[
    "AKTYWNE_OK",
    "BLAD_POLACZENIA_DANE_ZBUFOROWANE",
    "WYLACZONE",
]

StatusKonta = Literal["OCZEKUJACE_NA_AKTYWACJE", "AKTYWNE", "ZABLOKOWANE"]

ApiErrorCode = Literal["VALIDATION", "FORBIDDEN", "NOT_FOUND"]


class CamelDto(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
        from_attributes=True,
    )


class LokalizacjaDto(CamelDto):
    szerokoscGeograficzna: float
    dlugoscGeograficzna: float
    adresTekstowy: str | None = None
    promienMetrow: int | None = None


class AktorDto(CamelDto):
    email: str
    funkcja: RolaPracownika
    jednostkaSkrot: str | None = None


class ApiErrorResponse(CamelDto):
    code: ApiErrorCode
    message: str
    fieldErrors: dict[str, str] = {}