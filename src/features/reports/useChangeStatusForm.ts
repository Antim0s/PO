import { useMemo, useState } from 'react';
import { ApiError } from '../../api/ApiClient';
import {
    useChangeStatus,
    useJednostki,
    useZgloszenia,
} from '../../api/hooks';
import {
    PRIORYTETY_ZGLOSZENIA,
    type PriorytetZgloszenia,
    type StatusZgloszenia,
} from '../../domain/enums';
import {
    canAssignUnitForStatus,
    getAvailableTargetStatuses,
} from '../../domain/rules/reportActions';
import {
    validateZmianaStatusu,
    type FieldErrors,
    type ZmianaStatusuInput,
} from '../../domain/rules/statusRules';
import type { ZgloszenieDto } from '../../domain/types';
import {
    PRIORYTET_ZGLOSZENIA_META,
    STATUS_ZGLOSZENIA_META,
} from '../../i18n/labels';
import { useSession } from '../../session/SessionContext';
import { useToast } from '../../shared/ui/Toast';

export interface UseChangeStatusFormParams {
    zgloszenie: ZgloszenieDto;
    presetStatus?: StatusZgloszenia;
    onSuccess: () => void;
}

export function useChangeStatusForm({
                                        zgloszenie,
                                        presetStatus,
                                        onSuccess,
                                    }: UseChangeStatusFormParams) {
    const { aktor } = useSession();
    const { showToast } = useToast();
    const changeStatus = useChangeStatus();
    const { data: jednostki = [] } = useJednostki();
    const { data: wszystkieZgloszenia = [] } = useZgloszenia(
        {},
        aktor ?? undefined,
    );

    const availableStatuses = useMemo(
        () => getAvailableTargetStatuses(aktor, zgloszenie),
        [aktor, zgloszenie],
    );

    const initialStatus: StatusZgloszenia =
        presetStatus && availableStatuses.includes(presetStatus)
            ? presetStatus
            : (availableStatuses[0] ?? 'ZWERYFIKOWANE');

    const [nowyStatus, setNowyStatus] = useState<StatusZgloszenia>(initialStatus);
    const [jednostkaSkrot, setJednostkaSkrot] = useState<string>(
        zgloszenie.przypisanaJednostkaSkrot ?? '',
    );
    const [zgloszenieGlowneNumer, setZgloszenieGlowneNumer] = useState('');
    const [komentarzPubliczny, setKomentarzPubliczny] = useState('');
    const [notatkaWewnetrzna, setNotatkaWewnetrzna] = useState('');
    const [priorytet, setPriorytet] = useState<PriorytetZgloszenia>(zgloszenie.priorytet);
    const [czySpam, setCzySpam] = useState(false);
    const [errors, setErrors] = useState<FieldErrors>({});

    // REQ004 AC-05: priorytet sugerowany przez system, dyspozytor może go zmienić
    const showPriorityField = aktor?.funkcja === 'DYSPOZYTOR';
    const priorityOptions = PRIORYTETY_ZGLOSZENIA.map((p) => ({
        value: p,
        label:
            p === zgloszenie.sugerowanyPriorytet
                ? `${PRIORYTET_ZGLOSZENIA_META[p].label} (sugerowany)`
                : PRIORYTET_ZGLOSZENIA_META[p].label,
    }));

    const showUnitField = canAssignUnitForStatus(aktor, nowyStatus);
    const isCommentRequired =
        nowyStatus === 'ODRZUCONE' || nowyStatus === 'ROZWIAZANE';

    const buildInput = (): ZmianaStatusuInput => ({
        numer: zgloszenie.numerReferencyjny,
        nowyStatus,
        ...(jednostkaSkrot.trim() ? { jednostkaSkrot: jednostkaSkrot.trim() } : {}),
        ...(nowyStatus === 'DUPLIKAT' && zgloszenieGlowneNumer.trim()
            ? { zgloszenieGlowneNumer: zgloszenieGlowneNumer.trim() }
            : {}),
        ...(komentarzPubliczny.trim()
            ? { komentarzPubliczny: komentarzPubliczny.trim() }
            : {}),
        ...(notatkaWewnetrzna.trim()
            ? { notatkaWewnetrzna: notatkaWewnetrzna.trim() }
            : {}),
        ...(nowyStatus === 'ODRZUCONE' && czySpam ? { czySpam: true } : {}),
        ...(showPriorityField && priorytet !== zgloszenie.priorytet ? { priorytet } : {}),
    });

    const validate = (): FieldErrors => {
        if (!aktor) {
            return { form: 'Brak aktywnej sesji pracownika.' };
        }
        const nextErrors = validateZmianaStatusu(aktor, zgloszenie, buildInput(), {
            aktywneJednostki: jednostki,
            wszystkieZgloszenia,
        });
        setErrors(nextErrors);
        return nextErrors;
    };

    const submit = () => {
        if (!aktor) return;
        const validationErrors = validate();
        if (Object.keys(validationErrors).length > 0) {
            return;
        }

        changeStatus.mutate(
            { aktor, input: buildInput() },
            {
                onSuccess: (updated) => {
                    showToast({
                        message: `Zmieniono status zgłoszenia ${updated.numerReferencyjny}`,
                        description: `Nowy status: ${STATUS_ZGLOSZENIA_META[updated.aktualnyStatus].label}`,
                    });
                    onSuccess();
                },
                onError: (err) => {
                    if (err instanceof ApiError) {
                        setErrors(
                            Object.keys(err.fieldErrors).length > 0
                                ? err.fieldErrors
                                : { form: err.message },
                        );
                    } else {
                        setErrors({ form: 'Nie udało się zapisać zmiany statusu.' });
                    }
                },
            },
        );
    };

    const unitOptions = useMemo(
        () =>
            jednostki
                .filter((j) => j.czyAktywna)
                .map((j) => ({
                    value: j.skrotNazwy,
                    label: `${j.skrotNazwy} – ${j.nazwaJednostki}`,
                })),
        [jednostki],
    );

    const statusOptions = useMemo(
        () =>
            availableStatuses.map((s) => ({
                value: s,
                label: STATUS_ZGLOSZENIA_META[s].label,
            })),
        [availableStatuses],
    );

    return {
        nowyStatus,
        changeStatusValue: (next: StatusZgloszenia) => {
            setNowyStatus(next);
            setErrors({});
        },
        isStatusLocked: availableStatuses.length <= 1,
        statusOptions,
        showUnitField,
        jednostkaSkrot,
        setJednostkaSkrot,
        unitOptions,
        zgloszenieGlowneNumer,
        setZgloszenieGlowneNumer,
        komentarzPubliczny,
        setKomentarzPubliczny,
        notatkaWewnetrzna,
        setNotatkaWewnetrzna,
        isCommentRequired,
        showPriorityField,
        priorytet,
        setPriorytet,
        priorityOptions,
        czySpam,
        setCzySpam,
        errors,
        validate,
        submit,
        isPending: changeStatus.isPending,
    };
}