import { describe, expect, it } from 'vitest';
import { buildWpisHistorii, redactForResident } from './history';

describe('history rules', () => {
    it('D2-AC03: redactForResident usuwa notatkę wewnętrzną z wpisów historii i zachowuje komentarz publiczny', () => {
        const wpis1 = buildWpisHistorii({
            dataZmiany: '2026-11-18T08:00:00.000Z',
            status: 'NOWE',
            operatorZmianyEmail: null,
        });

        const wpis2 = buildWpisHistorii({
            dataZmiany: '2026-11-18T09:30:00.000Z',
            status: 'PRZYJETE_DO_REALIZACJI',
            komentarzPubliczny: '  Przekazano do ekipy drogowej.  ',
            notatkaWewnetrzna: '  Pilne, zgłaszający dzwonił 3 razy.  ',
            operatorZmianyEmail: 'dyspozytor@miasto.pl',
        });

        expect(wpis2.komentarzPubliczny).toBe('Przekazano do ekipy drogowej.');
        expect(wpis2.notatkaWewnetrzna).toBe('Pilne, zgłaszający dzwonił 3 razy.');

        const historiaPubliczna = redactForResident([wpis1, wpis2]);

        expect(historiaPubliczna).toHaveLength(2);
        expect(historiaPubliczna[1]?.komentarzPubliczny).toBe('Przekazano do ekipy drogowej.');
        expect(historiaPubliczna[1]?.notatkaWewnetrzna).toBeUndefined();
        expect('notatkaWewnetrzna' in (historiaPubliczna[1] ?? {})).toBe(false);
        // Oryginalny obiekt nie może zostać zmutowany
        expect(wpis2.notatkaWewnetrzna).toBe('Pilne, zgłaszający dzwonił 3 razy.');
    });
});