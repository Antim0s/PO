import { describe, expect, it } from 'vitest';
import type { KomunikatZewnetrzny, Zgloszenie } from './types';
import {
    czyAktywny,
    getAktualnyStatus,
    isReadOnly,
} from './selectors';

function makeZgloszenie(overrides: Partial<Zgloszenie> = {}): Zgloszenie {
    return {
        numerReferencyjny: 'ZGL-2026-000001',
        tytul: 'Uszkodzona nawierzchnia',
        opis: 'Głęboki ubytek w jezdni',
        dataUtworzenia: '2026-11-18T08:00:00.000Z',
        priorytet: 'STANDARDOWY',
        flagaKolizjiZPlanowanymWylaczeniem: false,
        autorEmail: 'jan@example.pl',
        kategoriaKod: 'DZIURA',
        lokalizacja: { szerokoscGeograficzna: 50.0617, dlugoscGeograficzna: 19.9373 },
        zdjecia: [],
        poparcia: [],
        historiaZmian: [
            {
                dataZmiany: '2026-11-18T08:00:00.000Z',
                status: 'NOWE',
                operatorZmianyEmail: null,
            },
        ],
        ...overrides,
    };
}

function makeKomunikat(
    overrides: Partial<KomunikatZewnetrzny> = {},
): KomunikatZewnetrzny {
    return {
        idZewnetrzneDostawcy: 'KOM-1',
        dostawca: 'Wodociągi Miejskie',
        tytul: 'Prace na sieci wodociągowej',
        trescKomunikatu: 'Planowana przerwa w dostawie wody.',
        dataRozpoczecia: '2026-11-18T10:00:00.000Z',
        planowanaDataZakonczenia: '2026-11-18T16:00:00.000Z',
        dataPobrania: '2026-11-18T07:00:00.000Z',
        typKomunikatu: 'PLANOWANE_WYLACZENIE',
        rodzajMediow: 'WODOCIAGI_I_KANALIZACJA',
        obszarObowiazywania: { szerokoscGeograficzna: 50.0617, dlugoscGeograficzna: 19.9373 },
        promienMetrow: 600,
        ...overrides,
    };
}

describe('getAktualnyStatus', () => {
    it('wyznacza status na podstawie ostatniego chronologicznie wpisu historii', () => {
        const zgloszenie = makeZgloszenie({
            historiaZmian: [
                {
                    dataZmiany: '2026-11-18T08:00:00.000Z',
                    status: 'NOWE',
                    operatorZmianyEmail: null,
                },
                {
                    dataZmiany: '2026-11-18T10:30:00.000Z',
                    status: 'PRZYJETE_DO_REALIZACJI',
                    operatorZmianyEmail: 'dyspozytor@miasto.pl',
                },
                {
                    dataZmiany: '2026-11-18T09:15:00.000Z',
                    status: 'ZWERYFIKOWANE',
                    operatorZmianyEmail: 'dyspozytor@miasto.pl',
                },
            ],
        });

        expect(getAktualnyStatus(zgloszenie)).toBe('PRZYJETE_DO_REALIZACJI');
    });

    it('przy identycznym znaczniku czasu wybiera wpis dopisany później', () => {
        const zgloszenie = makeZgloszenie({
            historiaZmian: [
                {
                    dataZmiany: '2026-11-18T08:00:00.000Z',
                    status: 'NOWE',
                    operatorZmianyEmail: null,
                },
                {
                    dataZmiany: '2026-11-18T08:00:00.000Z',
                    status: 'ZWERYFIKOWANE',
                    operatorZmianyEmail: 'dyspozytor@miasto.pl',
                },
            ],
        });

        expect(getAktualnyStatus(zgloszenie)).toBe('ZWERYFIKOWANE');
    });
});

describe('czyAktywny', () => {
    it('poprawnie obsługuje punkty brzegowe rozpoczęcia i zakończenia', () => {
        const komunikat = makeKomunikat();

        expect(czyAktywny(komunikat, '2026-11-18T09:59:59.999Z')).toBe(false);
        expect(czyAktywny(komunikat, '2026-11-18T10:00:00.000Z')).toBe(true);
        expect(czyAktywny(komunikat, '2026-11-18T13:00:00.000Z')).toBe(true);
        expect(czyAktywny(komunikat, '2026-11-18T16:00:00.000Z')).toBe(true);
        expect(czyAktywny(komunikat, '2026-11-18T16:00:00.001Z')).toBe(false);
    });

    it('traktuje komunikat bez planowanej daty zakończenia jako aktywny od startu', () => {
        const awaria = makeKomunikat({
            typKomunikatu: 'AWARIA_SIECIOWA',
            planowanaDataZakonczenia: undefined,
        });

        expect(czyAktywny(awaria, '2026-11-18T09:59:59.000Z')).toBe(false);
        expect(czyAktywny(awaria, '2026-11-25T12:00:00.000Z')).toBe(true);
    });
});

describe('isReadOnly', () => {
    it('zwraca true wyłącznie dla zgłoszenia ze statusem DUPLIKAT', () => {
        const zwykly = makeZgloszenie();
        const duplikat = makeZgloszenie({
            zgloszenieGlowneNumer: 'ZGL-2026-000099',
            historiaZmian: [
                {
                    dataZmiany: '2026-11-18T08:00:00.000Z',
                    status: 'DUPLIKAT',
                    operatorZmianyEmail: 'dyspozytor@miasto.pl',
                },
            ],
        });

        expect(isReadOnly(zwykly)).toBe(false);
        expect(isReadOnly(duplikat)).toBe(true);
    });
});