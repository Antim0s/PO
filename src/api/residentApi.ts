import type {
    KategoriaUsterki,
    KomunikatZewnetrznyDto,
    Lokalizacja,
} from '../domain/types';
import type { PoziomWeryfikacji, StatusZgloszenia } from '../domain/enums';
import { apiRequest } from './http/request';

export interface KontoMieszkanca {
    email: string;
    poziomWeryfikacji: PoziomWeryfikacji;
    statusKonta: 'OCZEKUJACE_NA_AKTYWACJE' | 'AKTYWNE' | 'ZABLOKOWANE';
}

export interface ZgloszeniePubliczne {
    numerReferencyjny: string;
    tytul: string;
    opis: string;
    dataUtworzenia: string;
    aktualnyStatus: StatusZgloszenia;
    lokalizacja: Lokalizacja;
    kategoria: KategoriaUsterki;
    zdjecia: string[];
    jednostkaNazwa: string | null;
    wagaWiarygodnosci: number;
    liczbaPoparc: number;
    ostatniKomentarz: string | null;
    czyMoje: boolean;
    czyPoparte: boolean;
}

export interface PodobneZgloszenie {
    numerReferencyjny: string;
    tytul: string;
    adresTekstowy: string | null;
    aktualnyStatus: StatusZgloszenia;
    odlegloscMetry: number;
    liczbaPoparc: number;
    czyMoje: boolean;
    czyPoparte: boolean;
    mozliwePoparcie: boolean;
}

export interface NoweZgloszenie {
    tytul: string;
    opis: string;
    kategoriaKod: string;
    szerokoscGeograficzna: number;
    dlugoscGeograficzna: number;
    adresTekstowy?: string;
    promienMetrow?: number;
    zdjecia: string[];
}

export interface WpisPubliczny {
    dataZmiany: string;
    status: StatusZgloszenia;
    komentarzPubliczny: string | null;
}

export interface ZgloszenieSzczegoly extends ZgloszeniePubliczne {
    historiaZmian: WpisPubliczny[];
}

/** Piny kategoriaFiltra i obszarMapy z diagramu „Przeglądanie publicznych zgłoszeń”. */
export interface FiltrPublicznych {
    kategoriaKod?: string;
    obszarMapy?: { minLat: number; maxLat: number; minLon: number; maxLon: number };
}

function filtrQuery(filtr: FiltrPublicznych): string {
    const params = new URLSearchParams();
    if (filtr.kategoriaKod) params.set('kategoriaKod', filtr.kategoriaKod);
    if (filtr.obszarMapy) {
        for (const [k, v] of Object.entries(filtr.obszarMapy)) params.set(k, String(v));
    }
    const query = params.toString();
    return query ? `?${query}` : '';
}

export const residentApi = {
    listKonta: () => apiRequest<KontoMieszkanca[]>('/mieszkancy'),
    /** Aktualny status konta z bazy (REQ001 AC-06), a nie zapamiętany przy logowaniu. */
    mojeKonto: (email: string) => apiRequest<KontoMieszkanca>('/mieszkancy/me', { email }),
    listKategorie: () => apiRequest<KategoriaUsterki[]>('/kategorie'),
    listKomunikaty: () => apiRequest<KomunikatZewnetrznyDto[]>('/komunikaty-zewnetrzne'),
    listPubliczne: (email: string, filtr: FiltrPublicznych = {}) =>
        apiRequest<ZgloszeniePubliczne[]>(`/publiczne/zgloszenia${filtrQuery(filtr)}`, {
            email,
        }),
    szczegoly: (email: string, numer: string) =>
        apiRequest<ZgloszenieSzczegoly>(
            `/publiczne/zgloszenia/${encodeURIComponent(numer)}`,
            { email },
        ),
    listPodobne: (email: string, kategoriaKod: string, lat: number, lon: number) =>
        apiRequest<PodobneZgloszenie[]>(
            `/publiczne/podobne?${new URLSearchParams({
                kategoriaKod,
                lat: String(lat),
                lon: String(lon),
            })}`,
            { email },
        ),
    poprzyj: (email: string, numer: string) =>
        apiRequest<ZgloszeniePubliczne>(
            `/publiczne/zgloszenia/${encodeURIComponent(numer)}/poparcie`,
            { email, method: 'POST' },
        ),
    zglos: (email: string, dane: NoweZgloszenie) =>
        apiRequest<{ numerReferencyjny: string }>('/publiczne/zgloszenia', {
            email,
            method: 'POST',
            body: dane,
        }),
};
