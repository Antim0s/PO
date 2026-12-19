from __future__ import annotations

from datetime import UTC, datetime, timedelta
from urllib.parse import quote, unquote

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import Base
from app.domain.credibility import calculate_credibility_weight, suggest_priority
from app.models.accounts import MieszkaniecModel, PracownikObslugiModel
from app.models.dictionaries import (
    JednostkaOdpowiedzialnaModel,
    KategoriaUsterkiModel,
)
from app.models.external import (
    KomunikatZewnetrznyModel,
    ZrodloZewnetrzneModel,
)
from app.models.reports import (
    PoparcieZgloszeniaModel,
    WpisHistoriiStatusuModel,
    ZdjecieZgloszeniaModel,
    ZgloszenieModel,
)

SVG_PHOTO_1 = (
    "data:image/svg+xml;utf8,"
    "<svg xmlns='http://www.w3.org/2000/svg' width='320' height='180' viewBox='0 0 320 180'>"
    "<rect width='320' height='180' fill='%23334155'/>"
    "<polygon points='80,120 155,70 245,115 190,148' fill='%230f172a'/>"
    "<text x='16' y='28' fill='%23f8fafc' font-family='sans-serif' font-size='14'>Ubytek nawierzchni #1</text>"
    "</svg>"
)

SVG_PHOTO_2 = (
    "data:image/svg+xml;utf8,"
    "<svg xmlns='http://www.w3.org/2000/svg' width='320' height='180' viewBox='0 0 320 180'>"
    "<rect width='320' height='180' fill='%23475569'/>"
    "<line x1='0' y1='65' x2='320' y2='65' stroke='%2394a3b8' stroke-width='6'/>"
    "<circle cx='165' cy='112' r='34' fill='%231e293b'/>"
    "<text x='16' y='28' fill='%23f8fafc' font-family='sans-serif' font-size='14'>Zbliżenie przy torowisku #2</text>"
    "</svg>"
)

SVG_PHOTO_3 = (
    "data:image/svg+xml;utf8,"
    "<svg xmlns='http://www.w3.org/2000/svg' width='320' height='180' viewBox='0 0 320 180'>"
    "<rect width='320' height='180' fill='%231e293b'/>"
    "<rect x='110' y='55' width='100' height='70' rx='8' fill='%23f59e0b'/>"
    "<text x='16' y='28' fill='%23f8fafc' font-family='sans-serif' font-size='14'>Widok ogólny skrzyżowania #3</text>"
    "</svg>"
)



def _encode_svg(data_uri: str) -> str:
    """Poprawne kodowanie data URI (surowe znaki < > i polskie litery łamały obrazek)."""
    markup = unquote(data_uri.split(",", 1)[1])
    return "data:image/svg+xml;charset=utf-8," + quote(markup)


SVG_PHOTO_1, SVG_PHOTO_2, SVG_PHOTO_3 = (
    _encode_svg(uri) for uri in (SVG_PHOTO_1, SVG_PHOTO_2, SVG_PHOTO_3)
)

def _iso(dt: datetime) -> str:
    return dt.astimezone(UTC).isoformat().replace("+00:00", "Z")


def seed_database_if_empty(db: Session) -> None:
    count = db.scalar(select(func.count()).select_from(ZgloszenieModel)) or 0
    if count > 0:
        return
    seed_database(db)


def reset_database(db: Session) -> None:
    for table in reversed(Base.metadata.sorted_tables):
        db.execute(table.delete())
    db.commit()
    db.expunge_all()
    seed_database(db)


def seed_database(db: Session) -> None:
    now = datetime.now(UTC)

    jednostki = [
        JednostkaOdpowiedzialnaModel(
            skrot_nazwy="ZDIUM",
            nazwa_jednostki="Zarząd Dróg i Utrzymania Miasta",
            email_kontaktowy="zgloszenia@zdium.wroc.pl",
            telefon_alarmowy="71 372 00 10",
            czy_aktywna=True,
        ),
        JednostkaOdpowiedzialnaModel(
            skrot_nazwy="MPWIK",
            nazwa_jednostki="Miejskie Przedsiębiorstwo Wodociągów i Kanalizacji",
            email_kontaktowy="dyspozytor@mpwik.wroc.pl",
            telefon_alarmowy="994",
            czy_aktywna=True,
        ),
        JednostkaOdpowiedzialnaModel(
            skrot_nazwy="TAURON-DYS",
            nazwa_jednostki="Tauron Dystrybucja S.A. – Oddział Wrocław",
            email_kontaktowy="awarie.wroclaw@tauron-dystrybucja.pl",
            telefon_alarmowy="991",
            czy_aktywna=True,
        ),
        JednostkaOdpowiedzialnaModel(
            skrot_nazwy="ZZM",
            nazwa_jednostki="Zarząd Zieleni Miejskiej",
            email_kontaktowy="interwencje@zzm.wroc.pl",
            telefon_alarmowy="71 323 50 00",
            czy_aktywna=True,
        ),
        JednostkaOdpowiedzialnaModel(
            skrot_nazwy="WPO-STARE",
            nazwa_jednostki="Dawny Zakład Oczyszczania (Jednostka nieaktywna)",
            email_kontaktowy="archiwum@wpo.wroc.pl",
            telefon_alarmowy="71 000 00 00",
            czy_aktywna=False,
        ),
    ]
    db.add_all(jednostki)

    pracownicy = [
        PracownikObslugiModel(
            email="anna.nowak@um.wroc.pl",
            wyswietlana_nazwa="Anna Nowak (Dyspozytor główny)",
            funkcja="DYSPOZYTOR",
            jednostka_macierzysta_skrot=None,
            status_konta="AKTYWNE",
            data_rejestracji=_iso(now - timedelta(days=200)),
        ),
        PracownikObslugiModel(
            email="marek.zielinski@um.wroc.pl",
            wyswietlana_nazwa="Marek Zieliński (Dyspozytor zmiany)",
            funkcja="DYSPOZYTOR",
            jednostka_macierzysta_skrot=None,
            status_konta="AKTYWNE",
            data_rejestracji=_iso(now - timedelta(days=200)),
        ),
        PracownikObslugiModel(
            email="jan.kowalski@zdium.wroc.pl",
            wyswietlana_nazwa="Jan Kowalski (ZDIUM)",
            funkcja="PRZEDSTAWICIEL_SLUZB",
            jednostka_macierzysta_skrot="ZDIUM",
            status_konta="AKTYWNE",
            data_rejestracji=_iso(now - timedelta(days=200)),
        ),
        PracownikObslugiModel(
            email="ewa.wisniewska@mpwik.wroc.pl",
            wyswietlana_nazwa="Ewa Wiśniewska (MPWIK)",
            funkcja="PRZEDSTAWICIEL_SLUZB",
            jednostka_macierzysta_skrot="MPWIK",
            status_konta="AKTYWNE",
            data_rejestracji=_iso(now - timedelta(days=200)),
        ),
        PracownikObslugiModel(
            email="piotr.kaminski@tauron-dystrybucja.pl",
            wyswietlana_nazwa="Piotr Kamiński (Tauron)",
            funkcja="PRZEDSTAWICIEL_SLUZB",
            jednostka_macierzysta_skrot="TAURON-DYS",
            status_konta="AKTYWNE",
            data_rejestracji=_iso(now - timedelta(days=200)),
        ),
        PracownikObslugiModel(
            email="katarzyna.lewandowska@zzm.wroc.pl",
            wyswietlana_nazwa="Katarzyna Lewandowska (ZZM)",
            funkcja="PRZEDSTAWICIEL_SLUZB",
            jednostka_macierzysta_skrot="ZZM",
            status_konta="AKTYWNE",
            data_rejestracji=_iso(now - timedelta(days=200)),
        ),
    ]
    db.add_all(pracownicy)

    kategorie = [
        KategoriaUsterkiModel(
            kod_kategorii="OSW-LAT",
            nazwa="Awaria oświetlenia ulicznego",
            opis="Niedziałająca latarnia, migające źródło światła lub uszkodzony słup oświetleniowy.",
            punkty_bazowe_priorytetu=20,
            czy_zagrozenie_bezpieczenstwa=False,
            powiazany_rodzaj_mediow="OSWIETLENIE_ULICZNE",
            czy_aktywna=True,
        ),
        KategoriaUsterkiModel(
            kod_kategorii="WOD-WYC",
            nazwa="Wyciek wody / awaria wodociągu",
            opis="Zalanie jezdni lub chodnika, zapadnięta studzienka kanalizacyjna.",
            punkty_bazowe_priorytetu=50,
            czy_zagrozenie_bezpieczenstwa=False,
            powiazany_rodzaj_mediow="WODOCIAGI_I_KANALIZACJA",
            czy_aktywna=True,
        ),
        KategoriaUsterkiModel(
            kod_kategorii="DRG-UBY",
            nazwa="Ubytek w nawierzchni drogi",
            opis="Głęboka dziura w jezdni, uszkodzony krawężnik lub zapadnięta kostka brukowa.",
            punkty_bazowe_priorytetu=35,
            czy_zagrozenie_bezpieczenstwa=True,
            powiazany_rodzaj_mediow="INFRASTRUKTURA_DROGOWA",
            czy_aktywna=True,
        ),
        KategoriaUsterkiModel(
            kod_kategorii="ENE-KAB",
            nazwa="Zerwany przewód lub otwarta skrzynka energetyczna",
            opis="Bezpośrednie zagrożenie porażeniem prądem w przestrzeni publicznej.",
            punkty_bazowe_priorytetu=80,
            czy_zagrozenie_bezpieczenstwa=True,
            powiazany_rodzaj_mediow="ENERGIA_ELEKTRYCZNA",
            czy_aktywna=True,
        ),
        KategoriaUsterkiModel(
            kod_kategorii="ZIL-DRZ",
            nazwa="Powalone drzewo lub konar",
            opis="Zablokowany ciąg pieszy lub jezdnia przez powalone drzewo.",
            punkty_bazowe_priorytetu=40,
            czy_zagrozenie_bezpieczenstwa=False,
            powiazany_rodzaj_mediow=None,
            czy_aktywna=True,
        ),
        KategoriaUsterkiModel(
            kod_kategorii="CZY-ODP",
            nazwa="Przepełnione kosze lub zalegające odpady",
            opis="Przepełnione kosze uliczne, dzikie wysypiska i porzucone odpady.",
            punkty_bazowe_priorytetu=10,
            czy_zagrozenie_bezpieczenstwa=False,
            powiazany_rodzaj_mediow=None,
            czy_aktywna=True,
        ),
        KategoriaUsterkiModel(
            kod_kategorii="ARCH-TEST",
            nazwa="Kategoria archiwalna (testowa)",
            opis="Wycofana kategoria używana w starych zgłoszeniach.",
            punkty_bazowe_priorytetu=5,
            czy_zagrozenie_bezpieczenstwa=False,
            powiazany_rodzaj_mediow="INNE",
            czy_aktywna=False,
        ),
    ]
    db.add_all(kategorie)

    zrodla = [
        ZrodloZewnetrzneModel(
            nazwa_dostawcy="MPWiK Wrocław",
            adres_endpointu="https://api.mpwik.wroc.pl/v1/komunikaty",
            data_ostatniej_udanej_synchronizacji=_iso(now - timedelta(minutes=8)),
            obslugiwane_medium="WODOCIAGI_I_KANALIZACJA",
            status_polaczenia="AKTYWNE_OK",
        ),
        ZrodloZewnetrzneModel(
            nazwa_dostawcy="Tauron Dystrybucja",
            adres_endpointu="https://api.tauron-dystrybucja.pl/wroclaw/outages",
            data_ostatniej_udanej_synchronizacji=_iso(now - timedelta(minutes=14)),
            obslugiwane_medium="ENERGIA_ELEKTRYCZNA",
            status_polaczenia="AKTYWNE_OK",
        ),
        ZrodloZewnetrzneModel(
            nazwa_dostawcy="Fortum Wrocław",
            adres_endpointu="https://api.fortum.wroc.pl/komunikaty",
            data_ostatniej_udanej_synchronizacji=_iso(now - timedelta(hours=2)),
            obslugiwane_medium="CIEPLOWNICTWO",
            status_polaczenia="BLAD_POLACZENIA_DANE_ZBUFOROWANE",
        ),
    ]
    db.add_all(zrodla)

    komunikaty = [
        KomunikatZewnetrznyModel(
            id_zewnetrzne_dostawcy="WMK-2026-041",
            dostawca="MPWiK Wrocław",
            tytul="Planowana przerwa w dostawie wody – rejon ul. Świdnickiej i Oławskiej",
            tresc_komunikatu=(
                "W związku z wymianą zasuwy sekcyjnej na magistrali DN300 nastąpi "
                "czasowe wstrzymanie dostaw wody w budynkach przy ul. Świdnickiej, "
                "ul. Oławskiej oraz ul. Szewskiej."
            ),
            data_rozpoczecia=_iso(now - timedelta(hours=4)),
            planowana_data_zakonczenia=_iso(now + timedelta(hours=8)),
            data_pobrania=_iso(now - timedelta(minutes=8)),
            typ_komunikatu="PLANOWANE_WYLACZENIE",
            rodzaj_mediow="WODOCIAGI_I_KANALIZACJA",
            szerokosc_geograficzna=51.1104,
            dlugosc_geograficzna=17.0330,
            adres_tekstowy="ul. Świdnicka / ul. Szewskiej, Wrocław",
            promien_metrow=450,
        ),
        KomunikatZewnetrznyModel(
            id_zewnetrzne_dostawcy="TAURON-2026-118",
            dostawca="Tauron Dystrybucja",
            tytul="Awaria kabla średniego napięcia – rejon ul. Legnickiej",
            tresc_komunikatu=(
                "Trwa lokalizacja uszkodzenia linii kablowej SN zasilającej "
                "stacje transformatorowe w rejonie ul. Legnickiej i ul. Strzegomskiej."
            ),
            data_rozpoczecia=_iso(now - timedelta(hours=2)),
            planowana_data_zakonczenia=_iso(now + timedelta(hours=6)),
            data_pobrania=_iso(now - timedelta(minutes=14)),
            typ_komunikatu="AWARIA_SIECIOWA",
            rodzaj_mediow="ENERGIA_ELEKTRYCZNA",
            szerokosc_geograficzna=51.1087,
            dlugosc_geograficzna=17.0792,
            adres_tekstowy="ul. Legnicka 18, Wrocław",
            promien_metrow=600,
        ),
        KomunikatZewnetrznyModel(
            id_zewnetrzne_dostawcy="WMK-2026-099",
            dostawca="MPWiK Wrocław",
            tytul="Przyszłe prace modernizacyjne magistrali wodociągowej",
            tresc_komunikatu="Planowane prace w przyszłym tygodniu.",
            data_rozpoczecia=_iso(now + timedelta(days=5)),
            planowana_data_zakonczenia=_iso(now + timedelta(days=6)),
            data_pobrania=_iso(now - timedelta(minutes=8)),
            typ_komunikatu="PLANOWANE_WYLACZENIE",
            rodzaj_mediow="WODOCIAGI_I_KANALIZACJA",
            szerokosc_geograficzna=51.1104,
            dlugosc_geograficzna=17.0330,
            adres_tekstowy="ul. Świdnicka, Wrocław",
            promien_metrow=500,
        ),
        KomunikatZewnetrznyModel(
            id_zewnetrzne_dostawcy="WMK-2026-010",
            dostawca="MPWiK Wrocław",
            tytul="Zakończone wyłączenie konserwacyjne sieci wodociągowej",
            tresc_komunikatu="Prace konserwacyjne zostały zakończone.",
            data_rozpoczecia=_iso(now - timedelta(days=10)),
            planowana_data_zakonczenia=_iso(now - timedelta(days=9)),
            data_pobrania=_iso(now - timedelta(days=10)),
            typ_komunikatu="PLANOWANE_WYLACZENIE",
            rodzaj_mediow="WODOCIAGI_I_KANALIZACJA",
            szerokosc_geograficzna=51.1104,
            dlugosc_geograficzna=17.0330,
            adres_tekstowy="ul. Świdnicka, Wrocław",
            promien_metrow=500,
        ),
    ]
    db.add_all(komunikaty)

    mieszkancy = [
        MieszkaniecModel(
            email="jan.kowalski@wroclaw.pl",
            poziom_weryfikacji="EMAIL_PODSTAWOWY",
            status_konta="AKTYWNE",
            data_rejestracji=_iso(now - timedelta(days=90)),
        ),
        MieszkaniecModel(
            email="tomasz.mazur@example.pl",
            poziom_weryfikacji="ZEWNETRZNY_IDP_ZWERYFIKOWANY",
            status_konta="AKTYWNE",
            data_rejestracji=_iso(now - timedelta(days=90)),
        ),
        MieszkaniecModel(
            email="karolina.wojcik@example.pl",
            poziom_weryfikacji="ZEWNETRZNY_IDP_ZWERYFIKOWANY",
            status_konta="AKTYWNE",
            data_rejestracji=_iso(now - timedelta(days=90)),
        ),
        MieszkaniecModel(
            email="michal.krawczyk@example.pl",
            poziom_weryfikacji="EMAIL_PODSTAWOWY",
            status_konta="AKTYWNE",
            data_rejestracji=_iso(now - timedelta(days=90)),
        ),
        MieszkaniecModel(
            email="agnieszka.dabrowska@example.pl",
            poziom_weryfikacji="ZEWNETRZNY_IDP_ZWERYFIKOWANY",
            status_konta="AKTYWNE",
            data_rejestracji=_iso(now - timedelta(days=90)),
        ),
        MieszkaniecModel(
            email="pawel.szymanski@example.pl",
            poziom_weryfikacji="EMAIL_PODSTAWOWY",
            status_konta="AKTYWNE",
            data_rejestracji=_iso(now - timedelta(days=90)),
        ),
        MieszkaniecModel(
            email="zablokowany@example.pl",
            poziom_weryfikacji="EMAIL_PODSTAWOWY",
            status_konta="ZABLOKOWANE",
            data_rejestracji=_iso(now - timedelta(days=90)),
        ),
        MieszkaniecModel(
            email="nieaktywny@example.pl",
            poziom_weryfikacji="EMAIL_PODSTAWOWY",
            status_konta="OCZEKUJACE_NA_AKTYWACJE",
            data_rejestracji=_iso(now - timedelta(days=90)),
        ),
    ]
    db.add_all(mieszkancy)
    db.flush()

    def make_report(
        numer: str,
        tytul: str,
        opis: str,
        hours_ago: int,
        priorytet: str,
        autor_email: str,
        kategoria_kod: str,
        lat: float,
        lon: float,
        adres: str,
        historia: list[tuple[float, str, str | None, str | None, str | None]],
        jednostka_skrot: str | None = None,
        glowne_numer: str | None = None,
        zdjecia: list[tuple[str, str]] | None = None,
        poparcia: list[tuple[str, int, int, str | None]] | None = None,
    ) -> ZgloszenieModel:
        created = now - timedelta(hours=hours_ago)
        rep = ZgloszenieModel(
            numer_referencyjny=numer,
            tytul=tytul,
            opis=opis,
            data_utworzenia=_iso(created),
            priorytet=priorytet,
            flaga_kolizji_z_planowanym_wylaczeniem=False,
            autor_email=autor_email,
            kategoria_kod=kategoria_kod,
            szerokosc_geograficzna=lat,
            dlugosc_geograficzna=lon,
            adres_tekstowy=adres,
            przypisana_jednostka_skrot=jednostka_skrot,
            zgloszenie_glowne_numer=glowne_numer,
        )
        for h_ago, status, kom_pub, not_wew, op_email in historia:
            rep.historia_zmian.append(
                WpisHistoriiStatusuModel(
                    data_zmiany=_iso(now - timedelta(hours=h_ago)),
                    status=status,
                    komentarz_publiczny=kom_pub,
                    notatka_wewnetrzna=not_wew,
                    operator_zmiany_email=op_email,
                )
            )
        for idx, (svg_uri, alt_text) in enumerate(zdjecia or [], start=1):
            rep.zdjecia.append(
                ZdjecieZgloszeniaModel(
                    sciezka_pliku=svg_uri,
                    rozmiar_bajty=len(svg_uri),
                    format_pliku="image/svg+xml",
                    data_dodania=_iso(created + timedelta(minutes=idx)),
                    opis_alternatywny=alt_text,
                )
            )
        for m_email, p_hours_ago, waga, kom in poparcia or []:
            rep.poparcia.append(
                PoparcieZgloszeniaModel(
                    mieszkaniec_email=m_email,
                    data_poparcia=_iso(now - timedelta(hours=p_hours_ago)),
                    waga_glosu=waga,
                    komentarz_potwierdzajacy=kom,
                )
            )
        return rep

    reports = [
        make_report(
            numer="ZGL-2026-000001",
            tytul="Głęboka wyrwa w jezdni przy torowisku",
            opis=(
                "Bezpośrednio przy szynie tramwajowej powstał ubytek asfaltu o "
                "głębokości ok. 15 cm, stwarzający zagrożenie dla samochodów i rowerzystów."
            ),
            hours_ago=6,
            priorytet="KRYTYCZNY",
            autor_email="tomasz.mazur@example.pl",
            kategoria_kod="DRG-UBY",
            lat=51.1081,
            lon=17.0380,
            adres="ul. Piłsudskiego 15, Wrocław",
            historia=[
                (6, "NOWE", "Zgłoszenie przyjęte do systemu.", None, None),
                (
                    5.5,
                    "ZWERYFIKOWANE",
                    "Zgłoszenie zweryfikowane przez dyspozytora.",
                    None,
                    "anna.nowak@um.wroc.pl",
                ),
            ],
            zdjecia=[
                (SVG_PHOTO_1, "Głęboki ubytek asfaltu przy szynie tramwajowej"),
                (SVG_PHOTO_2, "Zbliżenie krawędzi wyrwy w jezdni"),
                (SVG_PHOTO_3, "Widok ogólny pasa ruchu na ul. Piłsudskiego"),
            ],
            poparcia=[
                ("karolina.wojcik@example.pl", 4, 3, "Potwierdzam, uszkodzone koło."),
                ("michal.krawczyk@example.pl", 3, 1, "Bardzo niebezpieczne miejsce."),
            ],
        ),
        make_report(
            numer="ZGL-2026-000002",
            tytul="Brak wody w kamienicach przy ul. Świdnickiej",
            opis="Od rana całkowity brak zimnej wody w pionach mieszkalnych.",
            hours_ago=3,
            priorytet="WYSOKI",
            autor_email="karolina.wojcik@example.pl",
            kategoria_kod="WOD-WYC",
            lat=51.1107,
            lon=17.0324,
            adres="ul. Świdnicka 24, Wrocław",
            historia=[
                (3, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
                (
                    2.5,
                    "ZWERYFIKOWANE",
                    "Zgłoszenie zweryfikowane przez dyspozytora.",
                    None,
                    "anna.nowak@um.wroc.pl",
                ),
            ],
            poparcia=[
                ("agnieszka.dabrowska@example.pl", 1, 3, "U nas również brak wody."),
            ],
        ),
        make_report(
            numer="ZGL-2026-000003",
            tytul="Spadek ciśnienia i brak wody na ul. Oławskiej",
            opis="Brak wody na wyższych kondygnacjach od godzin porannych.",
            hours_ago=2,
            priorytet="WYSOKI",
            autor_email="michal.krawczyk@example.pl",
            kategoria_kod="WOD-WYC",
            lat=51.1093,
            lon=17.0347,
            adres="ul. Oławska 12, Wrocław",
            historia=[
                (2, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
            ],
        ),
        make_report(
            numer="ZGL-2026-000004",
            tytul="Uszkodzona studzienka kanalizacyjna na skrzyżowaniu",
            opis="Luźny właz kanalizacyjny hałasuje i unosi się przy przejeździe aut.",
            hours_ago=10,
            priorytet="WYSOKI",
            autor_email="agnieszka.dabrowska@example.pl",
            kategoria_kod="WOD-WYC",
            lat=51.1060,
            lon=17.0422,
            adres="ul. Ruska 18, Wrocław",
            historia=[
                (10, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
                (
                    8,
                    "ZWERYFIKOWANE",
                    "Potwierdzono lokalizację na monitoringu miejskim.",
                    "Wymaga interwencji pogotowia kanalizacyjnego.",
                    "anna.nowak@um.wroc.pl",
                ),
            ],
        ),
        make_report(
            numer="ZGL-2026-000005",
            tytul="Złamana gałąź zwisająca nad ścieżką rowerową",
            opis="Nadłamany konar drzewa zwisa na wysokości ok. 2 metrów nad drogą dla rowerów.",
            hours_ago=5,
            priorytet="STANDARDOWY",
            autor_email="pawel.szymanski@example.pl",
            kategoria_kod="ZIL-DRZ",
            lat=51.0912,
            lon=17.0132,
            adres="ul. Ślężna 30, Wrocław",
            historia=[
                (5, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
            ],
        ),
        make_report(
            numer="ZGL-2026-000006",
            tytul="Zapadnięte płyty chodnikowe przy przystanku",
            opis="Nierówna nawierzchnia chodnika tuż przy wiacie przystankowej.",
            hours_ago=7,
            priorytet="STANDARDOWY",
            autor_email="tomasz.mazur@example.pl",
            kategoria_kod="DRG-UBY",
            lat=51.1134,
            lon=17.0457,
            adres="ul. Kołłątaja 8, Wrocław",
            historia=[
                (7, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
            ],
        ),
        make_report(
            numer="ZGL-2026-000007",
            tytul="Brak zasilania w szafce oświetleniowej przy ul. Legnickiej",
            opis="Cały ciąg lamp po północnej stronie alei nie świeci po zmroku.",
            hours_ago=4,
            priorytet="WYSOKI",
            autor_email="karolina.wojcik@example.pl",
            kategoria_kod="ENE-KAB",
            lat=51.1083,
            lon=17.0784,
            adres="ul. Legnicka 14, Wrocław",
            historia=[
                (4, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
                (
                    3,
                    "ZWERYFIKOWANE",
                    "Zweryfikowano zgłoszenie.",
                    "Sprawdzić korelację z awarią sieci SN Tauron.",
                    "marek.zielinski@um.wroc.pl",
                ),
            ],
        ),
        make_report(
            numer="ZGL-2026-000008",
            tytul="Nieświecąca latarnia przy przejściu dla pieszych",
            opis="Słup oświetleniowy nr 44 bezpośrednio przed zebrą jest wygaszony.",
            hours_ago=9,
            priorytet="STANDARDOWY",
            autor_email="michal.krawczyk@example.pl",
            kategoria_kod="OSW-LAT",
            lat=51.1002,
            lon=17.0502,
            adres="ul. Hubska 41, Wrocław",
            historia=[
                (9, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
            ],
        ),
        make_report(
            numer="ZGL-2026-000009",
            tytul="Przepełnione kosze na odpady w parku",
            opis="Kosze wzdłuż alejki spacerowej są przepełnione po weekendzie.",
            hours_ago=11,
            priorytet="NISKI",
            autor_email="pawel.szymanski@example.pl",
            kategoria_kod="CZY-ODP",
            lat=51.1047,
            lon=17.0332,
            adres="Promenada Staromiejska, rejon ul. Podwale",
            historia=[
                (11, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
            ],
        ),
        make_report(
            numer="ZGL-2026-000010",
            tytul="Uszkodzony krawężnik i zapadnięta studzienka przy ul. Powstańców Śląskich",
            opis="Wykruszony krawężnik zatoki autobusowej i zapadnięta kratka ściekowa.",
            hours_ago=18,
            priorytet="WYSOKI",
            autor_email="tomasz.mazur@example.pl",
            kategoria_kod="DRG-UBY",
            lat=51.1127,
            lon=17.0622,
            adres="ul. Powstańców Śląskich 22, Wrocław",
            jednostka_skrot="ZDIUM",
            historia=[
                (18, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
                (
                    16,
                    "PRZYJETE_DO_REALIZACJI",
                    "Sprawa przekazana do Zarządu Dróg i Utrzymania Miasta.",
                    "[AUTO] Przypisano jednostkę: ZDIUM",
                    "anna.nowak@um.wroc.pl",
                ),
            ],
        ),
        make_report(
            numer="ZGL-2026-000011",
            tytul="Migająca oprawa oświetleniowa na ul. Grabiszyńskiej",
            opis="Oprawa LED pulsuje z dużą częstotliwością.",
            hours_ago=20,
            priorytet="STANDARDOWY",
            autor_email="agnieszka.dabrowska@example.pl",
            kategoria_kod="OSW-LAT",
            lat=51.0990,
            lon=17.0444,
            adres="ul. Grabiszyńska 55, Wrocław",
            jednostka_skrot="TAURON-DYS",
            historia=[
                (20, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
                (
                    17,
                    "PRZYJETE_DO_REALIZACJI",
                    "Przekazano do Tauron Dystrybucja.",
                    "[AUTO] Przypisano jednostkę: TAURON-DYS",
                    "anna.nowak@um.wroc.pl",
                ),
            ],
        ),
        make_report(
            numer="ZGL-2026-000012",
            tytul="Naprawa nawierzchni asfaltowej na ul. Traugutta",
            opis="Spękania siatkowe i wykruszenia na prawym pasie ruchu.",
            hours_ago=28,
            priorytet="STANDARDOWY",
            autor_email="karolina.wojcik@example.pl",
            kategoria_kod="DRG-UBY",
            lat=51.1036,
            lon=17.0560,
            adres="ul. Traugutta 31, Wrocław",
            jednostka_skrot="ZDIUM",
            historia=[
                (28, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
                (
                    25,
                    "PRZYJETE_DO_REALIZACJI",
                    "Skierowano do ZDIUM.",
                    "[AUTO] Przypisano jednostkę: ZDIUM",
                    "anna.nowak@um.wroc.pl",
                ),
                (
                    12,
                    "W_TRAKCIE_NAPRAWY",
                    "Brygada ZDIUM rozpoczęła frezowanie nawierzchni.",
                    None,
                    "jan.kowalski@zdium.wroc.pl",
                ),
            ],
        ),
        make_report(
            numer="ZGL-2026-000013",
            tytul="Nielegalne wysypisko gabarytów przy ul. Krakowskiej",
            opis="Porzucone stare meble i opony przy wiacie śmietnikowej.",
            hours_ago=30,
            priorytet="STANDARDOWY",
            autor_email="michal.krawczyk@example.pl",
            kategoria_kod="CZY-ODP",
            lat=51.0827,
            lon=17.0692,
            adres="ul. Krakowska 72, Wrocław",
            jednostka_skrot="ZZM",
            historia=[
                (30, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
                (
                    26,
                    "PRZYJETE_DO_REALIZACJI",
                    "Przekazano do ZZM.",
                    "[AUTO] Przypisano jednostkę: ZZM",
                    "marek.zielinski@um.wroc.pl",
                ),
                (
                    14,
                    "W_TRAKCIE_NAPRAWY",
                    "Zespół ZZM w drodze na miejsce.",
                    None,
                    "katarzyna.lewandowska@zzm.wroc.pl",
                ),
            ],
        ),
        make_report(
            numer="ZGL-2026-000014",
            tytul="Załatana wyrwa na ul. Jedności Narodowej",
            opis="Ubytek w nawierzchni w pobliżu przejścia dla pieszych.",
            hours_ago=48,
            priorytet="STANDARDOWY",
            autor_email="tomasz.mazur@example.pl",
            kategoria_kod="DRG-UBY",
            lat=51.1164,
            lon=17.0227,
            adres="ul. Jedności Narodowej 48, Wrocław",
            jednostka_skrot="ZDIUM",
            historia=[
                (48, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
                (
                    44,
                    "PRZYJETE_DO_REALIZACJI",
                    "Przekazano do ZDIUM.",
                    "[AUTO] Przypisano jednostkę: ZDIUM",
                    "anna.nowak@um.wroc.pl",
                ),
                (
                    36,
                    "W_TRAKCIE_NAPRAWY",
                    "Rozpoczęto prace naprawcze.",
                    None,
                    "jan.kowalski@zdium.wroc.pl",
                ),
                (
                    24,
                    "ROZWIAZANE",
                    "Nawierzchnia została naprawiona masą asfaltową.",
                    None,
                    "jan.kowalski@zdium.wroc.pl",
                ),
            ],
        ),
        make_report(
            numer="ZGL-2026-000015",
            tytul="Zgłoszenie dotyczące terenu prywatnego",
            opis="Prośba o przycięcie krzewów na prywatnej posesji.",
            hours_ago=32,
            priorytet="NISKI",
            autor_email="pawel.szymanski@example.pl",
            kategoria_kod="ZIL-DRZ",
            lat=51.1152,
            lon=17.0162,
            adres="ul. Sienkiewicza 19, Wrocław",
            historia=[
                (32, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
                (
                    29,
                    "ODRZUCONE",
                    "Wskazana działka stanowi własność prywatną i nie podlega zarządowi miasta.",
                    None,
                    "anna.nowak@um.wroc.pl",
                ),
            ],
        ),
    ]

    db.add_all(reports)
    db.flush()

    duplikat = make_report(
        numer="ZGL-2026-000016",
        tytul="Kolejne zgłoszenie wyrwy na ul. Piłsudskiego",
        opis="Duża dziura w asfalcie przy torach tramwajowych na wysokości nr 15-17.",
        hours_ago=5,
        priorytet="WYSOKI",
        autor_email="agnieszka.dabrowska@example.pl",
        kategoria_kod="DRG-UBY",
        lat=51.1082,
        lon=17.0382,
        adres="ul. Piłsudskiego 17, Wrocław",
        glowne_numer="ZGL-2026-000001",
        historia=[
            (5, "NOWE", "Zgłoszenie zarejestrowane.", None, None),
            (
                4,
                "DUPLIKAT",
                "Zgłoszenie zostało połączone ze sprawą główną ZGL-2026-000001.",
                None,
                "anna.nowak@um.wroc.pl",
            ),
        ],
    )
    db.add(duplikat)
    db.flush()

    # RB-08: priorytet startowy = priorytet sugerowany w chwili zgłoszenia
    for rep in [*reports, duplikat]:
        waga = calculate_credibility_weight(
            rep.kategoria.punkty_bazowe_priorytetu, rep.autor.poziom_weryfikacji, []
        )
        rep.priorytet = suggest_priority(
            waga, rep.kategoria.czy_zagrozenie_bezpieczenstwa
        )
    db.commit()