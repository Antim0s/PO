from __future__ import annotations

from app.schemas.common import (
    CamelDto,
    IsoDateTime,
    LokalizacjaDto,
    PoziomWeryfikacji,
    PriorytetZgloszenia,
    StatusKonta,
    StatusZgloszenia,
)
from app.schemas.dictionaries import (
    JednostkaOdpowiedzialnaDto,
    KategoriaUsterkiDto,
)
from app.schemas.external import KomunikatZewnetrznyDto


class MieszkaniecDto(CamelDto):
    email: str
    poziomWeryfikacji: PoziomWeryfikacji
    statusKonta: StatusKonta
    licznikOdrzuconychSpam: int


class PoparcieZgloszeniaDto(CamelDto):
    mieszkaniecEmail: str
    dataPoparcia: IsoDateTime
    wagaGlosu: int
    komentarzPotwierdzajacy: str | None = None


class ZdjecieZgloszeniaDto(CamelDto):
    sciezkaPliku: str
    rozmiarBajty: int
    formatPliku: str
    dataDodania: IsoDateTime
    opisAlternatywny: str | None = None


class WpisHistoriiStatusuDto(CamelDto):
    dataZmiany: IsoDateTime
    status: StatusZgloszenia
    komentarzPubliczny: str | None = None
    notatkaWewnetrzna: str | None = None
    operatorZmianyEmail: str | None = None
    czyOdrzuconeJakoSpam: bool = False


class ZgloszenieDto(CamelDto):
    numerReferencyjny: str
    tytul: str
    opis: str
    dataUtworzenia: IsoDateTime
    priorytet: PriorytetZgloszenia
    flagaKolizjiZPlanowanymWylaczeniem: bool
    autorEmail: str
    kategoriaKod: str
    lokalizacja: LokalizacjaDto
    zdjecia: list[ZdjecieZgloszeniaDto]
    przypisanaJednostkaSkrot: str | None = None
    zgloszenieGlowneNumer: str | None = None
    powiazanyKomunikatId: str | None = None
    poparcia: list[PoparcieZgloszeniaDto]
    historiaZmian: list[WpisHistoriiStatusuDto]
    aktualnyStatus: StatusZgloszenia
    wagaWiarygodnosci: int
    sugerowanyPriorytet: PriorytetZgloszenia
    autor: MieszkaniecDto
    kategoria: KategoriaUsterkiDto
    przypisanaJednostka: JednostkaOdpowiedzialnaDto | None = None
    powiazanyKomunikat: KomunikatZewnetrznyDto | None = None
    duplikatyNumery: list[str]


class ZmianaStatusuRequest(CamelDto):
    nowyStatus: StatusZgloszenia
    jednostkaSkrot: str | None = None
    zgloszenieGlowneNumer: str | None = None
    komentarzPubliczny: str | None = None
    notatkaWewnetrzna: str | None = None
    czySpam: bool = False
    priorytet: PriorytetZgloszenia | None = None


class PowiazKomunikatRequest(CamelDto):
    idZewnetrzneDostawcy: str