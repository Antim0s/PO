import type {
    JednostkaOdpowiedzialna,
    KategoriaUsterki,
    KomunikatZewnetrznyDto,
    PracownikObslugi,
    ZgloszenieDto,
    ZrodloZewnetrzne,
} from '../../domain/types';
import type {
    Aktor,
    ApiClient,
    KandydatKomunikat,
    ZgloszeniaFilter,
    ZmianaStatusuInput,
} from '../ApiClient';
import { apiRequest } from './request';

function buildZgloszeniaQuery(filter: ZgloszeniaFilter): string {
    const params = new URLSearchParams();
    filter.statusy?.forEach((status) => params.append('statusy', status));
    filter.priorytety?.forEach((priorytet) => params.append('priorytety', priorytet));
    if (filter.jednostkaSkrot) params.set('jednostkaSkrot', filter.jednostkaSkrot);
    if (filter.kategoriaKod) params.set('kategoriaKod', filter.kategoriaKod);
    if (filter.q && filter.q.trim()) params.set('q', filter.q.trim());

    const serialized = params.toString();
    return serialized ? `?${serialized}` : '';
}

const zgloszeniePath = (numer: string) => `/zgloszenia/${encodeURIComponent(numer)}`;

export const httpApi: ApiClient = {
    listPracownicy: () => apiRequest<PracownikObslugi[]>('/pracownicy'),
    listJednostki: () => apiRequest<JednostkaOdpowiedzialna[]>('/jednostki'),
    listKategorie: () => apiRequest<KategoriaUsterki[]>('/kategorie'),
    listZrodla: () => apiRequest<ZrodloZewnetrzne[]>('/zrodla'),
    listKomunikatyZewnetrzne: () =>
        apiRequest<KomunikatZewnetrznyDto[]>('/komunikaty-zewnetrzne'),

    listZgloszenia: (filter: ZgloszeniaFilter, aktor: Aktor) =>
        apiRequest<ZgloszenieDto[]>(`/zgloszenia${buildZgloszeniaQuery(filter)}`, {
            email: aktor.email,
        }),

    getZgloszenie: (numer: string, aktor: Aktor) =>
        apiRequest<ZgloszenieDto>(zgloszeniePath(numer), { email: aktor.email }),

    changeStatus: (aktor: Aktor, input: ZmianaStatusuInput) => {
        const { numer, ...payload } = input;
        return apiRequest<ZgloszenieDto>(`${zgloszeniePath(numer)}/status`, {
            email: aktor.email,
            method: 'POST',
            body: payload,
        });
    },

    findKomunikatyWZasiegu: (numer: string, aktor: Aktor) =>
        apiRequest<KandydatKomunikat[]>(`${zgloszeniePath(numer)}/komunikaty-w-zasiegu`, {
            email: aktor.email,
        }),

    linkKomunikat: (aktor: Aktor, numer: string, idZewnetrzneDostawcy: string) =>
        apiRequest<ZgloszenieDto>(`${zgloszeniePath(numer)}/powiaz-komunikat`, {
            email: aktor.email,
            method: 'POST',
            body: { idZewnetrzneDostawcy },
        }),

    resetDemo: async () => {
        await apiRequest<unknown>('/demo/reset', { method: 'POST' });
    },
};
