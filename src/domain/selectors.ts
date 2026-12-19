import type { StatusZgloszenia } from './enums';
import type {
    IsoDateTime,
    KomunikatZewnetrzny,
    Zgloszenie,
} from './types';

export function getAktualnyStatus(
    zgloszenie: Pick<Zgloszenie, 'historiaZmian'>,
): StatusZgloszenia {
    const pierwszy = zgloszenie.historiaZmian[0];
    if (!pierwszy) {
        throw new Error('Zgłoszenie musi zawierać co najmniej jeden wpis historii statusu.');
    }

    let najnowszy = pierwszy;
    let najnowszyCzas = Date.parse(pierwszy.dataZmiany);

    for (let i = 1; i < zgloszenie.historiaZmian.length; i += 1) {
        const wpis = zgloszenie.historiaZmian[i];
        if (!wpis) continue;

        const czas = Date.parse(wpis.dataZmiany);
        if (czas >= najnowszyCzas) {
            najnowszy = wpis;
            najnowszyCzas = czas;
        }
    }

    return najnowszy.status;
}

export function czyAktywny(
    komunikat: Pick<KomunikatZewnetrzny, 'dataRozpoczecia' | 'planowanaDataZakonczenia'>,
    teraz: IsoDateTime,
): boolean {
    const terazMs = Date.parse(teraz);
    const startMs = Date.parse(komunikat.dataRozpoczecia);

    if (terazMs < startMs) {
        return false;
    }

    if (komunikat.planowanaDataZakonczenia !== undefined) {
        const koniecMs = Date.parse(komunikat.planowanaDataZakonczenia);
        if (terazMs > koniecMs) {
            return false;
        }
    }

    return true;
}

export function isReadOnly(zgloszenie: Pick<Zgloszenie, 'historiaZmian'>): boolean {
    return getAktualnyStatus(zgloszenie) === 'DUPLIKAT';
}