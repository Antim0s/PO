from __future__ import annotations

from app.schemas.common import CamelDto, RodzajMediow, RolaPracownika


class JednostkaOdpowiedzialnaDto(CamelDto):
    skrotNazwy: str
    nazwaJednostki: str
    emailKontaktowy: str
    telefonAlarmowy: str
    czyAktywna: bool


class PracownikObslugiDto(CamelDto):
    email: str
    wyswietlanaNazwa: str
    funkcja: RolaPracownika
    jednostkaMacierzystaSkrot: str | None = None


class KategoriaUsterkiDto(CamelDto):
    kodKategorii: str
    nazwa: str
    opis: str
    punktyBazowePriorytetu: int
    czyZagrozenieBezpieczenstwa: bool
    powiazanyRodzajMediow: RodzajMediow | None = None
    czyAktywna: bool