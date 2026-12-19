import type {
    PoziomWeryfikacji,
    PriorytetZgloszenia,
    RodzajMediow,
    RolaPracownika,
    StatusZgloszenia,
    StatusZrodlaZewnetrznego,
    TypKomunikatuZewnetrznego,
} from './enums';

export type IsoDateTime = string;

export interface Lokalizacja {
    szerokoscGeograficzna: number;
    dlugoscGeograficzna: number;
    adresTekstowy?: string;
    promienMetrow?: number;
}

export interface ZdjecieZgloszenia {
    sciezkaPliku: string;
    rozmiarBajty: number;
    formatPliku: string;
    dataDodania: IsoDateTime;
    opisAlternatywny?: string;
}

export interface KategoriaUsterki {
    kodKategorii: string;
    nazwa: string;
    opis: string;
    punktyBazowePriorytetu: number;
    czyZagrozenieBezpieczenstwa: boolean;
    powiazanyRodzajMediow?: RodzajMediow;
    czyAktywna: boolean;
}

export interface JednostkaOdpowiedzialna {
    skrotNazwy: string;
    nazwaJednostki: string;
    emailKontaktowy: string;
    telefonAlarmowy: string;
    czyAktywna: boolean;
}

export interface PracownikObslugi {
    email: string;
    wyswietlanaNazwa: string;
    funkcja: RolaPracownika;
    jednostkaMacierzystaSkrot?: string;
}

export interface Mieszkaniec {
    email: string;
    poziomWeryfikacji: PoziomWeryfikacji;
    statusKonta?: 'OCZEKUJACE_NA_AKTYWACJE' | 'AKTYWNE' | 'ZABLOKOWANE';
    licznikOdrzuconychSpam?: number;
}

export interface PoparcieZgloszenia {
    mieszkaniecEmail: string;
    dataPoparcia: IsoDateTime;
    wagaGlosu: number;
    komentarzPotwierdzajacy?: string;
}

export interface WpisHistoriiStatusu {
    dataZmiany: IsoDateTime;
    status: StatusZgloszenia;
    komentarzPubliczny?: string;
    notatkaWewnetrzna?: string;
    operatorZmianyEmail: string | null;
    czyOdrzuconeJakoSpam?: boolean;
}

export interface KomunikatZewnetrzny {
    idZewnetrzneDostawcy: string;
    dostawca: string;
    tytul: string;
    trescKomunikatu: string;
    dataRozpoczecia: IsoDateTime;
    planowanaDataZakonczenia?: IsoDateTime;
    dataPobrania: IsoDateTime;
    typKomunikatu: TypKomunikatuZewnetrznego;
    rodzajMediow: RodzajMediow;
    obszarObowiazywania: Lokalizacja;
    promienMetrow: number;
}

export interface ZrodloZewnetrzne {
    nazwaDostawcy: string;
    adresEndpointu: string;
    dataOstatniejUdanejSynchronizacji: IsoDateTime;
    obslugiwaneMedium: RodzajMediow;
    statusPolaczenia: StatusZrodlaZewnetrznego;
}

export interface Zgloszenie {
    numerReferencyjny: string;
    tytul: string;
    opis: string;
    dataUtworzenia: IsoDateTime;
    priorytet: PriorytetZgloszenia;
    flagaKolizjiZPlanowanymWylaczeniem: boolean;
    autorEmail: string;
    kategoriaKod: string;
    lokalizacja: Lokalizacja;
    zdjecia: ZdjecieZgloszenia[];
    przypisanaJednostkaSkrot?: string;
    zgloszenieGlowneNumer?: string;
    powiazanyKomunikatId?: string;
    poparcia: PoparcieZgloszenia[];
    historiaZmian: WpisHistoriiStatusu[];
}

export interface KomunikatZewnetrznyDto extends KomunikatZewnetrzny {
    czyAktywny: boolean;
}

export interface ZgloszenieDto extends Zgloszenie {
    aktualnyStatus: StatusZgloszenia;
    wagaWiarygodnosci: number;
    sugerowanyPriorytet: PriorytetZgloszenia;
    autor: Mieszkaniec;
    kategoria: KategoriaUsterki;
    przypisanaJednostka?: JednostkaOdpowiedzialna;
    powiazanyKomunikat?: KomunikatZewnetrznyDto;
    duplikatyNumery: string[];
}