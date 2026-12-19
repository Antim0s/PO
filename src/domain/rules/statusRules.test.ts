import { describe, expect, it } from 'vitest';
import { STATUSY_ZGLOSZENIA } from '../enums';
import type { JednostkaOdpowiedzialna, Zgloszenie } from '../types';
import {
    SERVICE_TRANSITIONS,
    validateZmianaStatusu,
    type Aktor,
    type ValidateZmianaStatusuContext,
} from './statusRules';

const DYSPOZYTOR: Aktor = {
    email: 'dyspozytor@miasto.pl',
    funkcja: 'DYSPOZYTOR',
};

const SLUZBY_ZDM: Aktor = {
    email: 'jan.kowalski@zdm.pl',
    funkcja: 'PRZEDSTAWICIEL_SLUZB',
    jednostkaSkrot: 'ZDM',
};

const JEDNOSTKI: JednostkaOdpowiedzialna[] = [
    {
        skrotNazwy: 'ZDM',
        nazwaJednostki: 'Zarząd Dróg Miejskich',
        emailKontaktowy: 'kontakt@zdm.pl',
        telefonAlarmowy: '123456789',
        czyAktywna: true,
    },
    {
        skrotNazwy: 'MPO',
        nazwaJednostki: 'Miejskie Przedsiębiorstwo Oczyszczania',
        emailKontaktowy: 'kontakt@mpo.pl',
        telefonAlarmowy: '987654321',
        czyAktywna: true,
    },
    {
        skrotNazwy: 'ARCHIWUM',
        nazwaJednostki: 'Jednostka nieaktywna',
        emailKontaktowy: 'old@miasto.pl',
        telefonAlarmowy: '000000000',
        czyAktywna: false,
    },
];

function makeZgloszenie(overrides: Partial<Zgloszenie> = {}): Zgloszenie {
    return {
        numerReferencyjny: 'ZGL-2026-000001',
        tytul: 'Uszkodzona studzienka',
        opis: 'Zapadnięta pokrywa studzienki na pasie ruchu',
        dataUtworzenia: '2026-11-18T08:00:00.000Z',
        priorytet: 'WYSOKI',
        flagaKolizjiZPlanowanymWylaczeniem: false,
        autorEmail: 'mieszkaniec@example.pl',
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

function makeCtx(wszystkieZgloszenia: Zgloszenie[]): ValidateZmianaStatusuContext {
    return {
        aktywneJednostki: JEDNOSTKI,
        wszystkieZgloszenia,
    };
}

describe('validateZmianaStatusu i SERVICE_TRANSITIONS', () => {
    it('D1-AC02: PRZYJETE_DO_REALIZACJI wymusza wybór aktywnej jednostki odpowiedzialnej', () => {
        const zgloszenie = makeZgloszenie();
        const ctx = makeCtx([zgloszenie]);

        const bezJednostki = validateZmianaStatusu(
            DYSPOZYTOR,
            zgloszenie,
            { numer: zgloszenie.numerReferencyjny, nowyStatus: 'PRZYJETE_DO_REALIZACJI' },
            ctx,
        );
        expect(bezJednostki.jednostkaSkrot).toBe('Wskaż jednostkę odpowiedzialną');

        const nieaktywnaJednostka = validateZmianaStatusu(
            DYSPOZYTOR,
            zgloszenie,
            {
                numer: zgloszenie.numerReferencyjny,
                nowyStatus: 'PRZYJETE_DO_REALIZACJI',
                jednostkaSkrot: 'ARCHIWUM',
            },
            ctx,
        );
        expect(nieaktywnaJednostka.jednostkaSkrot).toBe('Wskaż jednostkę odpowiedzialną');

        const poprawnaJednostka = validateZmianaStatusu(
            DYSPOZYTOR,
            zgloszenie,
            {
                numer: zgloszenie.numerReferencyjny,
                nowyStatus: 'PRZYJETE_DO_REALIZACJI',
                jednostkaSkrot: 'ZDM',
            },
            ctx,
        );
        expect(poprawnaJednostka).toEqual({});
    });

    it('D1-AC03: ODRZUCONE wymusza niepusty komentarz publiczny po przycięciu białych znaków', () => {
        const zgloszenie = makeZgloszenie();
        const ctx = makeCtx([zgloszenie]);

        const puste = validateZmianaStatusu(
            DYSPOZYTOR,
            zgloszenie,
            {
                numer: zgloszenie.numerReferencyjny,
                nowyStatus: 'ODRZUCONE',
                komentarzPubliczny: '   ',
            },
            ctx,
        );
        expect(puste.komentarzPubliczny).toBe('Uzasadnienie musi mieć co najmniej 15 znaków');

        const poprawne = validateZmianaStatusu(
            DYSPOZYTOR,
            zgloszenie,
            {
                numer: zgloszenie.numerReferencyjny,
                nowyStatus: 'ODRZUCONE',
                komentarzPubliczny: 'Zgłoszenie dotyczy terenu prywatnego.',
            },
            ctx,
        );
        expect(poprawne).toEqual({});
    });

    it('D1-AC04: DUPLIKAT wymaga istniejącego zgłoszenia głównego niebędącego duplikatem i blokuje dalsze zmiany', () => {
        const zgloszenie = makeZgloszenie({ numerReferencyjny: 'ZGL-2026-000001' });
        const glowne = makeZgloszenie({ numerReferencyjny: 'ZGL-2026-000002' });
        const innyDuplikat = makeZgloszenie({
            numerReferencyjny: 'ZGL-2026-000003',
            zgloszenieGlowneNumer: 'ZGL-2026-000002',
            historiaZmian: [
                {
                    dataZmiany: '2026-11-18T09:00:00.000Z',
                    status: 'DUPLIKAT',
                    operatorZmianyEmail: DYSPOZYTOR.email,
                },
            ],
        });
        const ctx = makeCtx([zgloszenie, glowne, innyDuplikat]);

        expect(
            validateZmianaStatusu(
                DYSPOZYTOR,
                zgloszenie,
                { numer: zgloszenie.numerReferencyjny, nowyStatus: 'DUPLIKAT' },
                ctx,
            ).zgloszenieGlowneNumer,
        ).toBe('Wskaż istniejące zgłoszenie główne');

        expect(
            validateZmianaStatusu(
                DYSPOZYTOR,
                zgloszenie,
                {
                    numer: zgloszenie.numerReferencyjny,
                    nowyStatus: 'DUPLIKAT',
                    zgloszenieGlowneNumer: 'ZGL-2026-000001',
                },
                ctx,
            ).zgloszenieGlowneNumer,
        ).toBe('Wskaż istniejące zgłoszenie główne');

        expect(
            validateZmianaStatusu(
                DYSPOZYTOR,
                zgloszenie,
                {
                    numer: zgloszenie.numerReferencyjny,
                    nowyStatus: 'DUPLIKAT',
                    zgloszenieGlowneNumer: 'ZGL-2026-000003',
                },
                ctx,
            ).zgloszenieGlowneNumer,
        ).toBe('Wskaż istniejące zgłoszenie główne');

        expect(
            validateZmianaStatusu(
                DYSPOZYTOR,
                zgloszenie,
                {
                    numer: zgloszenie.numerReferencyjny,
                    nowyStatus: 'DUPLIKAT',
                    zgloszenieGlowneNumer: 'ZGL-2026-000002',
                },
                ctx,
            ),
        ).toEqual({});

        expect(
            validateZmianaStatusu(
                DYSPOZYTOR,
                innyDuplikat,
                { numer: innyDuplikat.numerReferencyjny, nowyStatus: 'ZWERYFIKOWANE' },
                ctx,
            ).form,
        ).toBeDefined();
    });

    it('D2-AC01: Dyspozytor może ręcznie zmienić status na dowolny docelowy (przy spełnieniu wymagań pól)', () => {
        const glowne = makeZgloszenie({ numerReferencyjny: 'ZGL-2026-000010' });
        const zgloszenie = makeZgloszenie({
            numerReferencyjny: 'ZGL-2026-000001',
            przypisanaJednostkaSkrot: 'ZDM',
            historiaZmian: [
                {
                    dataZmiany: '2026-11-18T08:00:00.000Z',
                    status: 'W_TRAKCIE_NAPRAWY',
                    operatorZmianyEmail: DYSPOZYTOR.email,
                },
            ],
        });
        const ctx = makeCtx([zgloszenie, glowne]);

        for (const cel of STATUSY_ZGLOSZENIA) {
            if (cel === 'W_TRAKCIE_NAPRAWY') continue;

            const bledy = validateZmianaStatusu(
                DYSPOZYTOR,
                zgloszenie,
                {
                    numer: zgloszenie.numerReferencyjny,
                    nowyStatus: cel,
                    jednostkaSkrot: 'ZDM',
                    komentarzPubliczny: 'Uzasadnienie zmiany statusu.',
                    zgloszenieGlowneNumer: 'ZGL-2026-000010',
                },
                ctx,
            );

            expect(bledy).toEqual({});
        }
    });

    it('S1-AC02: Przedstawiciel służb może wykonywać wyłącznie przejścia PRZYJETE_DO_REALIZACJI -> W_TRAKCIE_NAPRAWY -> ROZWIAZANE dla własnej jednostki', () => {
        expect(SERVICE_TRANSITIONS).toEqual({
            PRZYJETE_DO_REALIZACJI: ['W_TRAKCIE_NAPRAWY'],
            W_TRAKCIE_NAPRAWY: ['ROZWIAZANE'],
        });

        const przyjeteZdm = makeZgloszenie({
            przypisanaJednostkaSkrot: 'ZDM',
            historiaZmian: [
                {
                    dataZmiany: '2026-11-18T08:00:00.000Z',
                    status: 'PRZYJETE_DO_REALIZACJI',
                    operatorZmianyEmail: DYSPOZYTOR.email,
                },
            ],
        });
        const przyjeteMpo = makeZgloszenie({
            numerReferencyjny: 'ZGL-2026-000005',
            przypisanaJednostkaSkrot: 'MPO',
            historiaZmian: [
                {
                    dataZmiany: '2026-11-18T08:00:00.000Z',
                    status: 'PRZYJETE_DO_REALIZACJI',
                    operatorZmianyEmail: DYSPOZYTOR.email,
                },
            ],
        });
        const ctx = makeCtx([przyjeteZdm, przyjeteMpo]);

        expect(
            validateZmianaStatusu(
                SLUZBY_ZDM,
                przyjeteZdm,
                { numer: przyjeteZdm.numerReferencyjny, nowyStatus: 'W_TRAKCIE_NAPRAWY' },
                ctx,
            ),
        ).toEqual({});

        expect(
            validateZmianaStatusu(
                SLUZBY_ZDM,
                przyjeteZdm,
                {
                    numer: przyjeteZdm.numerReferencyjny,
                    nowyStatus: 'ROZWIAZANE',
                    komentarzPubliczny: 'Pominięcie etapu',
                },
                ctx,
            ).form,
        ).toBeDefined();

        expect(
            validateZmianaStatusu(
                SLUZBY_ZDM,
                przyjeteMpo,
                { numer: przyjeteMpo.numerReferencyjny, nowyStatus: 'W_TRAKCIE_NAPRAWY' },
                ctx,
            ).form,
        ).toBeDefined();
    });

    it('S1-AC03: Zakończenie naprawy (ROZWIAZANE) wymaga komentarza publicznego', () => {
        const wTrakcie = makeZgloszenie({
            przypisanaJednostkaSkrot: 'ZDM',
            historiaZmian: [
                {
                    dataZmiany: '2026-11-18T09:00:00.000Z',
                    status: 'W_TRAKCIE_NAPRAWY',
                    operatorZmianyEmail: SLUZBY_ZDM.email,
                },
            ],
        });
        const ctx = makeCtx([wTrakcie]);

        const bezKomentarza = validateZmianaStatusu(
            SLUZBY_ZDM,
            wTrakcie,
            {
                numer: wTrakcie.numerReferencyjny,
                nowyStatus: 'ROZWIAZANE',
                komentarzPubliczny: '  ',
            },
            ctx,
        );
        expect(bezKomentarza.komentarzPubliczny).toBe(
            'Uzasadnienie musi mieć co najmniej 15 znaków',
        );

        const zaKrotki = validateZmianaStatusu(
            SLUZBY_ZDM,
            wTrakcie,
            {
                numer: wTrakcie.numerReferencyjny,
                nowyStatus: 'ROZWIAZANE',
                komentarzPubliczny: 'Naprawione.',
            },
            ctx,
        );
        expect(zaKrotki.komentarzPubliczny).toBeDefined();

        const zKomentarzem = validateZmianaStatusu(
            SLUZBY_ZDM,
            wTrakcie,
            {
                numer: wTrakcie.numerReferencyjny,
                nowyStatus: 'ROZWIAZANE',
                komentarzPubliczny: 'Pokrywa studzienki została wymieniona i zabezpieczona.',
            },
            ctx,
        );
        expect(zKomentarzem).toEqual({});
    });
});
describe('reguły zgodne z backendem', () => {
    it('RB-06: zgłoszenie z duplikatami nie może samo zostać duplikatem', () => {
        const glowne = makeZgloszenie({ numerReferencyjny: 'ZGL-2026-000001' });
        const duplikat = makeZgloszenie({
            numerReferencyjny: 'ZGL-2026-000002',
            zgloszenieGlowneNumer: 'ZGL-2026-000001',
            historiaZmian: [
                { dataZmiany: '2026-11-18T09:00:00.000Z', status: 'DUPLIKAT', operatorZmianyEmail: DYSPOZYTOR.email },
            ],
        });
        const inne = makeZgloszenie({ numerReferencyjny: 'ZGL-2026-000003' });
        const bledy = validateZmianaStatusu(
            DYSPOZYTOR,
            glowne,
            { numer: glowne.numerReferencyjny, nowyStatus: 'DUPLIKAT', zgloszenieGlowneNumer: inne.numerReferencyjny },
            makeCtx([glowne, duplikat, inne]),
        );
        expect(bledy.zgloszenieGlowneNumer).toMatch(/przypięte duplikaty/);
    });

    it('REQ004: spam tylko przy odrzuceniu, priorytet zmienia tylko dyspozytor', () => {
        const zgloszenie = makeZgloszenie({
            przypisanaJednostkaSkrot: 'ZDM',
            historiaZmian: [
                { dataZmiany: '2026-11-18T09:00:00.000Z', status: 'PRZYJETE_DO_REALIZACJI', operatorZmianyEmail: DYSPOZYTOR.email },
            ],
        });
        const ctx = makeCtx([zgloszenie]);
        expect(
            validateZmianaStatusu(DYSPOZYTOR, zgloszenie, { numer: zgloszenie.numerReferencyjny, nowyStatus: 'ZWERYFIKOWANE', czySpam: true }, ctx).czySpam,
        ).toBeDefined();
        expect(
            validateZmianaStatusu(SLUZBY_ZDM, zgloszenie, { numer: zgloszenie.numerReferencyjny, nowyStatus: 'W_TRAKCIE_NAPRAWY', priorytet: 'NISKI' }, ctx).priorytet,
        ).toBeDefined();
    });
});
