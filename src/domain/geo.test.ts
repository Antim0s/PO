import { describe, expect, it } from 'vitest';
import { haversineMetry } from './geo';

describe('haversineMetry', () => {
    it('zwraca 0 dla identycznych współrzędnych', () => {
        const punkt = { szerokoscGeograficzna: 50.0617, dlugoscGeograficzna: 19.9373 };

        expect(haversineMetry(punkt, punkt)).toBe(0);
    });

    it('oblicza dystans zgodnie ze znaną odległością geograficzną', () => {
        // Rynek Główny w Krakowie -> Zamek Królewski na Wawelu (~880–930 m)
        const rynek = { szerokoscGeograficzna: 50.0617, dlugoscGeograficzna: 19.9373 };
        const wawel = { szerokoscGeograficzna: 50.054, dlugoscGeograficzna: 19.9354 };

        const dystans = haversineMetry(rynek, wawel);

        expect(dystans).toBeGreaterThan(840);
        expect(dystans).toBeLessThan(920);
        expect(haversineMetry(wawel, rynek)).toBeCloseTo(dystans, 6);
    });
});