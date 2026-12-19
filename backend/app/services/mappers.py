from __future__ import annotations

from datetime import datetime

from app.domain.credibility import (
    calculate_credibility_weight,
    count_rejected_as_spam,
    suggest_priority,
    get_current_status,
    is_komunikat_active,
)
from app.models.accounts import PracownikObslugiModel
from app.models.dictionaries import (
    JednostkaOdpowiedzialnaModel,
    KategoriaUsterkiModel,
)
from app.models.external import (
    KomunikatZewnetrznyModel,
    ZrodloZewnetrzneModel,
)
from app.models.reports import ZgloszenieModel
from app.schemas.common import LokalizacjaDto
from app.schemas.dictionaries import (
    JednostkaOdpowiedzialnaDto,
    KategoriaUsterkiDto,
    PracownikObslugiDto,
)
from app.schemas.external import (
    KomunikatZewnetrznyDto,
    ZrodloZewnetrzneDto,
)
from app.schemas.reports import (
    MieszkaniecDto,
    PoparcieZgloszeniaDto,
    WpisHistoriiStatusuDto,
    ZdjecieZgloszeniaDto,
    ZgloszenieDto,
)


def to_jednostka_dto(
    model: JednostkaOdpowiedzialnaModel,
) -> JednostkaOdpowiedzialnaDto:
    return JednostkaOdpowiedzialnaDto(
        skrotNazwy=model.skrot_nazwy,
        nazwaJednostki=model.nazwa_jednostki,
        emailKontaktowy=model.email_kontaktowy,
        telefonAlarmowy=model.telefon_alarmowy,
        czyAktywna=model.czy_aktywna,
    )


def to_pracownik_dto(model: PracownikObslugiModel) -> PracownikObslugiDto:
    return PracownikObslugiDto(
        email=model.email,
        wyswietlanaNazwa=model.wyswietlana_nazwa,
        funkcja=model.funkcja,  # type: ignore[arg-type]
        jednostkaMacierzystaSkrot=model.jednostka_macierzysta_skrot,
    )


def to_kategoria_dto(model: KategoriaUsterkiModel) -> KategoriaUsterkiDto:
    return KategoriaUsterkiDto(
        kodKategorii=model.kod_kategorii,
        nazwa=model.nazwa,
        opis=model.opis,
        punktyBazowePriorytetu=model.punkty_bazowe_priorytetu,
        czyZagrozenieBezpieczenstwa=model.czy_zagrozenie_bezpieczenstwa,
        powiazanyRodzajMediow=model.powiazany_rodzaj_mediow,  # type: ignore[arg-type]
        czyAktywna=model.czy_aktywna,
    )


def to_zrodlo_dto(model: ZrodloZewnetrzneModel) -> ZrodloZewnetrzneDto:
    return ZrodloZewnetrzneDto(
        nazwaDostawcy=model.nazwa_dostawcy,
        adresEndpointu=model.adres_endpointu,
        dataOstatniejUdanejSynchronizacji=model.data_ostatniej_udanej_synchronizacji,
        obslugiwaneMedium=model.obslugiwane_medium,  # type: ignore[arg-type]
        statusPolaczenia=model.status_polaczenia,
    )


def to_komunikat_dto(
    model: KomunikatZewnetrznyModel,
    now: datetime | None = None,
) -> KomunikatZewnetrznyDto:
    return KomunikatZewnetrznyDto(
        idZewnetrzneDostawcy=model.id_zewnetrzne_dostawcy,
        dostawca=model.dostawca,
        tytul=model.tytul,
        trescKomunikatu=model.tresc_komunikatu,
        dataRozpoczecia=model.data_rozpoczecia,
        planowanaDataZakonczenia=model.planowana_data_zakonczenia,
        dataPobrania=model.data_pobrania,
        typKomunikatu=model.typ_komunikatu,  # type: ignore[arg-type]
        rodzajMediow=model.rodzaj_mediow,  # type: ignore[arg-type]
        obszarObowiazywania=LokalizacjaDto(
            szerokoscGeograficzna=model.szerokosc_geograficzna,
            dlugoscGeograficzna=model.dlugosc_geograficzna,
            adresTekstowy=model.adres_tekstowy,
        ),
        promienMetrow=model.promien_metrow,
        czyAktywny=is_komunikat_active(model, now),
    )


def to_zgloszenie_dto(
    model: ZgloszenieModel,
    now: datetime | None = None,
) -> ZgloszenieDto:
    aktualny_status = get_current_status(model.historia_zmian)
    waga = calculate_credibility_weight(
        model.kategoria.punkty_bazowe_priorytetu,
        model.autor.poziom_weryfikacji,
        model.poparcia,
    )

    return ZgloszenieDto(
        numerReferencyjny=model.numer_referencyjny,
        tytul=model.tytul,
        opis=model.opis,
        dataUtworzenia=model.data_utworzenia,
        priorytet=model.priorytet,  # type: ignore[arg-type]
        flagaKolizjiZPlanowanymWylaczeniem=model.flaga_kolizji_z_planowanym_wylaczeniem,
        autorEmail=model.autor_email,
        kategoriaKod=model.kategoria_kod,
        lokalizacja=LokalizacjaDto(
            szerokoscGeograficzna=model.szerokosc_geograficzna,
            dlugoscGeograficzna=model.dlugosc_geograficzna,
            adresTekstowy=model.adres_tekstowy,
            promienMetrow=model.promien_metrow,
        ),
        zdjecia=[
            ZdjecieZgloszeniaDto(
                sciezkaPliku=z.sciezka_pliku,
                rozmiarBajty=z.rozmiar_bajty,
                formatPliku=z.format_pliku,
                dataDodania=z.data_dodania,
                opisAlternatywny=z.opis_alternatywny,
            )
            for z in model.zdjecia
        ],
        przypisanaJednostkaSkrot=model.przypisana_jednostka_skrot,
        zgloszenieGlowneNumer=model.zgloszenie_glowne_numer,
        powiazanyKomunikatId=model.powiazany_komunikat_id,
        poparcia=[
            PoparcieZgloszeniaDto(
                mieszkaniecEmail=p.mieszkaniec_email,
                dataPoparcia=p.data_poparcia,
                wagaGlosu=p.waga_glosu,
                komentarzPotwierdzajacy=p.komentarz_potwierdzajacy,
            )
            for p in model.poparcia
        ],
        historiaZmian=[
            WpisHistoriiStatusuDto(
                dataZmiany=h.data_zmiany,
                status=h.status,  # type: ignore[arg-type]
                komentarzPubliczny=h.komentarz_publiczny,
                notatkaWewnetrzna=h.notatka_wewnetrzna,
                operatorZmianyEmail=h.operator_zmiany_email,
                czyOdrzuconeJakoSpam=h.czy_odrzucone_jako_spam,
            )
            for h in model.historia_zmian
        ],
        aktualnyStatus=aktualny_status,
        wagaWiarygodnosci=waga,
        sugerowanyPriorytet=suggest_priority(
            waga, model.kategoria.czy_zagrozenie_bezpieczenstwa
        ),
        autor=MieszkaniecDto(
            email=model.autor.email,
            poziomWeryfikacji=model.autor.poziom_weryfikacji,  # type: ignore[arg-type]
            statusKonta=model.autor.status_konta,  # type: ignore[arg-type]
            licznikOdrzuconychSpam=count_rejected_as_spam(model.autor.zgloszenia),
        ),
        kategoria=to_kategoria_dto(model.kategoria),
        przypisanaJednostka=(
            to_jednostka_dto(model.przypisana_jednostka)
            if model.przypisana_jednostka
            else None
        ),
        powiazanyKomunikat=(
            to_komunikat_dto(model.powiazany_komunikat, now)
            if model.powiazany_komunikat
            else None
        ),
        duplikatyNumery=[d.numer_referencyjny for d in model.duplikaty],
    )