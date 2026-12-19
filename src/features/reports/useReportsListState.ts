import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { PriorytetZgloszenia } from '../../domain/enums';

export type ReportsViewMode = 'tabela' | 'mapa';

export function useReportsListState() {
    const [searchParams, setSearchParams] = useSearchParams();

    const widok: ReportsViewMode =
        searchParams.get('widok') === 'mapa' ? 'mapa' : 'tabela';
    const selectedNumer = searchParams.get('z') ?? undefined;

    const [q, setQ] = useState('');
    const [priorytety, setPriorytety] = useState<PriorytetZgloszenia[]>([]);
    const [kategoriaKod, setKategoriaKod] = useState('');

    const updateParam = useCallback(
        (key: string, value: string | undefined) => {
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    if (value) {
                        next.set(key, value);
                    } else {
                        next.delete(key);
                    }
                    return next;
                },
                { replace: true },
            );
        },
        [setSearchParams],
    );

    const togglePriorytet = useCallback((priorytet: PriorytetZgloszenia) => {
        setPriorytety((prev) =>
            prev.includes(priorytet)
                ? prev.filter((p) => p !== priorytet)
                : [...prev, priorytet],
        );
    }, []);

    const clearBaseFilters = useCallback(() => {
        setQ('');
        setPriorytety([]);
        setKategoriaKod('');
    }, []);

    return {
        searchParams,
        updateParam,
        widok,
        setWidok: (nextWidok: ReportsViewMode) => updateParam('widok', nextWidok),
        selectedNumer,
        selectZgloszenie: (numer: string | undefined) => updateParam('z', numer),
        q,
        setQ,
        priorytety,
        togglePriorytet,
        kategoriaKod,
        setKategoriaKod,
        clearBaseFilters,
    };
}