import { useState } from 'react';
import { ApiError } from '../../api/ApiClient';
import { useKomunikatyWZasiegu, useLinkKomunikat } from '../../api/hooks';
import type { ZgloszenieDto } from '../../domain/types';
import { useSession } from '../../session/SessionContext';
import { useToast } from '../../shared/ui/Toast';

export interface UseLinkExternalDialogParams {
    open: boolean;
    zgloszenie: ZgloszenieDto;
    onSuccess: () => void;
}

export function useLinkExternalDialog({
                                          open,
                                          zgloszenie,
                                          onSuccess,
                                      }: UseLinkExternalDialogParams) {
    const { aktor } = useSession();
    const { showToast } = useToast();
    const {
        data: kandydaci = [],
        isLoading,
        isError,
        refetch,
    } = useKomunikatyWZasiegu(zgloszenie.numerReferencyjny, open);
    const linkKomunikat = useLinkKomunikat();

    const [selectedId, setSelectedId] = useState<string>(
        zgloszenie.powiazanyKomunikatId ?? '',
    );
    const [submitError, setSubmitError] = useState<string | null>(null);

    const submit = () => {
        if (!aktor || !selectedId) return;
        setSubmitError(null);

        const wybranyKandydat = kandydaci.find(
            (k) => k.komunikat.idZewnetrzneDostawcy === selectedId,
        );

        linkKomunikat.mutate(
            {
                aktor,
                numer: zgloszenie.numerReferencyjny,
                idZewnetrzneDostawcy: selectedId,
            },
            {
                onSuccess: () => {
                    const isPlanowane =
                        wybranyKandydat?.komunikat.typKomunikatu === 'PLANOWANE_WYLACZENIE';
                    showToast({
                        message: `Powiązano zgłoszenie ${zgloszenie.numerReferencyjny} z komunikatem zewnętrznym.`,
                        ...(isPlanowane
                            ? {
                                description:
                                    'Ustawiono flagę kolizji i dodano komentarz publiczny dla zgłaszającego',
                            }
                            : {}),
                    });
                    onSuccess();
                },
                onError: (err) => {
                    if (err instanceof ApiError) {
                        setSubmitError(err.message);
                    } else {
                        setSubmitError('Nie udało się powiązać komunikatu zewnętrznego.');
                    }
                },
            },
        );
    };

    return {
        kandydaci,
        isLoading,
        isError,
        refetch,
        selectedId,
        setSelectedId,
        submitError,
        submit,
        isPending: linkKomunikat.isPending,
    };
}