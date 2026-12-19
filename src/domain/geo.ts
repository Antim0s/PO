import type { Lokalizacja } from './types';

const PROMIEN_ZIEMI_METRY = 6_371_000;

function stopnieNaRadiany(stopnie: number): number {
    return (stopnie * Math.PI) / 180;
}

export function haversineMetry(
    a: Pick<Lokalizacja, 'szerokoscGeograficzna' | 'dlugoscGeograficzna'>,
    b: Pick<Lokalizacja, 'szerokoscGeograficzna' | 'dlugoscGeograficzna'>,
): number {
    const dLat = stopnieNaRadiany(b.szerokoscGeograficzna - a.szerokoscGeograficzna);
    const dLon = stopnieNaRadiany(b.dlugoscGeograficzna - a.dlugoscGeograficzna);
    const lat1 = stopnieNaRadiany(a.szerokoscGeograficzna);
    const lat2 = stopnieNaRadiany(b.szerokoscGeograficzna);

    const sinDLat = Math.sin(dLat / 2);
    const sinDLon = Math.sin(dLon / 2);

    const h =
        sinDLat * sinDLat +
        Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;

    const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
    return PROMIEN_ZIEMI_METRY * c;
}