import type { StatusZgloszenia } from '../enums';
import type { IsoDateTime, WpisHistoriiStatusu } from '../types';

export interface BuildWpisHistoriiParams {
    dataZmiany: IsoDateTime;
    status: StatusZgloszenia;
    komentarzPubliczny?: string;
    notatkaWewnetrzna?: string;
    operatorZmianyEmail: string | null;
}

export function buildWpisHistorii(params: BuildWpisHistoriiParams): WpisHistoriiStatusu {
    const komentarz = params.komentarzPubliczny?.trim();
    const notatka = params.notatkaWewnetrzna?.trim();

    return {
        dataZmiany: params.dataZmiany,
        status: params.status,
        operatorZmianyEmail: params.operatorZmianyEmail,
        ...(komentarz ? { komentarzPubliczny: komentarz } : {}),
        ...(notatka ? { notatkaWewnetrzna: notatka } : {}),
    };
}

export function redactForResident(
    historia: readonly WpisHistoriiStatusu[],
): WpisHistoriiStatusu[] {
    return historia.map((wpis) => {
        const kopia: WpisHistoriiStatusu = { ...wpis };
        delete kopia.notatkaWewnetrzna;
        return kopia;
    });
}