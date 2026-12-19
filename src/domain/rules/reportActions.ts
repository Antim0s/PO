import { STATUSY_ZGLOSZENIA, type StatusZgloszenia } from '../enums';
import { isReadOnly } from '../selectors';
import type { ZgloszenieDto } from '../types';
import { SERVICE_TRANSITIONS, validateZmianaStatusu } from './statusRules';

type Aktor = Parameters<typeof validateZmianaStatusu>[0];

export type ReportActionButtonVariant =
    | 'primary'
    | 'secondary'
    | 'danger'
    | 'ghost';

export type ReportActionDescriptor =
    | {
    id: string;
    kind: 'status';
    label: string;
    variant: ReportActionButtonVariant;
    disabled: boolean;
    presetStatus?: StatusZgloszenia;
}
    | {
    id: string;
    kind: 'link-external';
    label: string;
    variant: ReportActionButtonVariant;
    disabled: boolean;
};

export function getAvailableTargetStatuses(
    aktor: Aktor | null,
    zgloszenie: ZgloszenieDto,
): StatusZgloszenia[] {
    if (!aktor || isReadOnly(zgloszenie)) {
        return [];
    }

    if (aktor.funkcja === 'PRZEDSTAWICIEL_SLUZB') {
        return [...(SERVICE_TRANSITIONS[zgloszenie.aktualnyStatus] ?? [])];
    }

    return STATUSY_ZGLOSZENIA.filter((s) => s !== zgloszenie.aktualnyStatus);
}

export function canAssignUnitForStatus(
    aktor: Aktor | null,
    targetStatus: StatusZgloszenia,
): boolean {
    if (!aktor || aktor.funkcja !== 'DYSPOZYTOR') {
        return false;
    }

    return (
        targetStatus === 'PRZYJETE_DO_REALIZACJI' ||
        targetStatus === 'W_TRAKCIE_NAPRAWY' ||
        targetStatus === 'ROZWIAZANE'
    );
}

export function getAvailableReportActions(
    aktor: Aktor | null,
    zgloszenie: ZgloszenieDto,
): ReportActionDescriptor[] {
    if (!aktor || isReadOnly(zgloszenie)) {
        return [];
    }

    const current = zgloszenie.aktualnyStatus;

    if (aktor.funkcja === 'PRZEDSTAWICIEL_SLUZB') {
        if (current === 'PRZYJETE_DO_REALIZACJI') {
            return [
                {
                    id: 'start-repair',
                    kind: 'status',
                    presetStatus: 'W_TRAKCIE_NAPRAWY',
                    label: 'Rozpocznij naprawę',
                    variant: 'primary',
                    disabled: false,
                },
            ];
        }

        if (current === 'W_TRAKCIE_NAPRAWY') {
            return [
                {
                    id: 'finish-repair',
                    kind: 'status',
                    presetStatus: 'ROZWIAZANE',
                    label: 'Zakończ naprawę',
                    variant: 'primary',
                    disabled: false,
                },
            ];
        }

        return [];
    }

    return [
        {
            id: 'verify',
            kind: 'status',
            presetStatus: 'ZWERYFIKOWANE',
            label: 'Zweryfikuj',
            variant: 'secondary',
            disabled: current === 'ZWERYFIKOWANE',
        },
        {
            id: 'delegate',
            kind: 'status',
            presetStatus: 'PRZYJETE_DO_REALIZACJI',
            label: 'Deleguj',
            variant: 'primary',
            disabled: current === 'PRZYJETE_DO_REALIZACJI',
        },
        {
            id: 'reject',
            kind: 'status',
            presetStatus: 'ODRZUCONE',
            label: 'Odrzuć',
            variant: 'danger',
            disabled: current === 'ODRZUCONE',
        },
        {
            id: 'duplicate',
            kind: 'status',
            presetStatus: 'DUPLIKAT',
            label: 'Oznacz jako duplikat',
            variant: 'secondary',
            disabled: false,
        },
        {
            id: 'change-status',
            kind: 'status',
            presetStatus: undefined,
            label: 'Zmień status…',
            variant: 'ghost',
            disabled: false,
        },
        {
            id: 'link-external',
            kind: 'link-external',
            label: 'Powiąż z awarią sieciową',
            variant: 'secondary',
            disabled:
                current === 'ROZWIAZANE' ||
                current === 'ODRZUCONE' ||
                !zgloszenie.kategoria.powiazanyRodzajMediow,
        },
    ];
}