import type { Aktor, ZgloszeniaFilter } from './ApiClient';

export const queryKeys = {
    zgloszeniaAll: ['zgloszenia'] as const,
    zgloszenia: (filter: ZgloszeniaFilter, aktor?: Aktor) =>
        [
            'zgloszenia',
            filter,
            aktor?.funkcja ?? null,
            aktor?.jednostkaSkrot ?? null,
        ] as const,
    zgloszenie: (numer: string) => ['zgloszenie', numer] as const,
    komunikaty: ['komunikaty'] as const,
    kandydaciKomunikaty: (numer: string) =>
        ['komunikaty', 'kandydaci', numer] as const,
    pracownicy: ['pracownicy'] as const,
    jednostki: ['jednostki'] as const,
    kategorie: ['kategorie'] as const,
    zrodla: ['zrodla'] as const,
};