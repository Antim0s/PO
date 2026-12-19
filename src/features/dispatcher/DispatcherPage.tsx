import { useMemo, useState } from 'react';
import {
    useKategorie,
    useKomunikatyZewnetrzne,
    useZgloszenia,
} from '../../api/hooks';
import type { StatusZgloszenia } from '../../domain/enums';
import {
    sortReportsByCredibility,
    sortReportsByPriority,
} from '../../domain/rules/reportSorting';
import { useSession } from '../../session/SessionContext';
import { Button } from '../../shared/ui/Button';
import { Spinner } from '../../shared/ui/Spinner';
import { TopBar } from '../../shared/ui/TopBar';
import { ReportPanel } from '../reports/ReportPanel';
import { ReportsMap } from '../reports/ReportsMap';
import { ReportsTable } from '../reports/ReportsTable';
import { useReportsListState } from '../reports/useReportsListState';
import { ExternalSourcesBar } from './ExternalSourcesBar';
import { QueueFilters } from './QueueFilters';

type DispatcherTab = 'kolejka' | 'wszystkie';

const QUEUE_STATUSES: StatusZgloszenia[] = ['NOWE', 'ZWERYFIKOWANE'];

export function DispatcherPage() {
    const { aktor } = useSession();
    const list = useReportsListState();

    const zakladka: DispatcherTab =
        list.searchParams.get('zakladka') === 'wszystkie' ? 'wszystkie' : 'kolejka';

    const [statusyWszystkie, setStatusyWszystkie] = useState<StatusZgloszenia[]>(
        [],
    );

    const aktywneStatusy =
        zakladka === 'kolejka'
            ? QUEUE_STATUSES
            : statusyWszystkie.length > 0
                ? statusyWszystkie
                : undefined;

    const { data: kategorie = [] } = useKategorie();
    const { data: komunikaty = [] } = useKomunikatyZewnetrzne();
    const {
        data: surowaLista = [],
        isLoading,
        isError,
        refetch,
    } = useZgloszenia(
        {
            ...(aktywneStatusy ? { statusy: aktywneStatusy } : {}),
            ...(list.priorytety.length > 0 ? { priorytety: list.priorytety } : {}),
            ...(list.kategoriaKod ? { kategoriaKod: list.kategoriaKod } : {}),
            ...(list.q.trim() ? { q: list.q.trim() } : {}),
        },
        aktor ?? undefined,
    );

    const zgloszenia = useMemo(
        () =>
            zakladka === 'kolejka'
                ? sortReportsByCredibility(surowaLista)
                : sortReportsByPriority(surowaLista),
        [surowaLista, zakladka],
    );

    const toggleStatus = (status: StatusZgloszenia) => {
        setStatusyWszystkie((prev) =>
            prev.includes(status)
                ? prev.filter((s) => s !== status)
                : [...prev, status],
        );
    };

    const clearFilters = () => {
        list.clearBaseFilters();
        setStatusyWszystkie([]);
    };

    return (
        <div className="min-h-screen flex flex-col bg-slate-50">
            <TopBar />

            <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-4 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">
                            Panel Dyspozytora
                        </h1>
                        <p className="text-xs text-slate-600">
                            {zakladka === 'kolejka'
                                ? 'Kolejka zgłoszeń wymagających weryfikacji (statusy: Nowe, Zweryfikowane), według wagi wiarygodności'
                                : 'Pełny rejestr zgłoszeń we wszystkich statusach'}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div
                            role="tablist"
                            aria-label="Zakładki zgłoszeń"
                            className="inline-flex rounded-lg border border-slate-200 bg-white p-1"
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected={zakladka === 'kolejka'}
                                onClick={() => list.updateParam('zakladka', 'kolejka')}
                                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    zakladka === 'kolejka'
                                        ? 'bg-blue-600 text-white'
                                        : 'text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                Kolejka (Nowe, Zweryfikowane)
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={zakladka === 'wszystkie'}
                                onClick={() => list.updateParam('zakladka', 'wszystkie')}
                                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    zakladka === 'wszystkie'
                                        ? 'bg-blue-600 text-white'
                                        : 'text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                Wszystkie
                            </button>
                        </div>

                        <div
                            role="group"
                            aria-label="Tryb prezentacji listy"
                            className="inline-flex rounded-lg border border-slate-200 bg-white p-1"
                        >
                            <button
                                type="button"
                                aria-pressed={list.widok === 'tabela'}
                                onClick={() => list.setWidok('tabela')}
                                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    list.widok === 'tabela'
                                        ? 'bg-slate-900 text-white'
                                        : 'text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                Tabela
                            </button>
                            <button
                                type="button"
                                aria-pressed={list.widok === 'mapa'}
                                onClick={() => list.setWidok('mapa')}
                                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    list.widok === 'mapa'
                                        ? 'bg-slate-900 text-white'
                                        : 'text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                Mapa
                            </button>
                        </div>
                    </div>
                </div>

                <ExternalSourcesBar />

                <QueueFilters
                    q={list.q}
                    onQChange={list.setQ}
                    priorytety={list.priorytety}
                    onTogglePriorytet={list.togglePriorytet}
                    kategoriaKod={list.kategoriaKod}
                    onKategoriaChange={list.setKategoriaKod}
                    kategorie={kategorie}
                    statusFilter={
                        zakladka === 'wszystkie'
                            ? { selected: statusyWszystkie, onToggle: toggleStatus }
                            : undefined
                    }
                    onClearFilters={clearFilters}
                />

                {isLoading && (
                    <div className="flex justify-center rounded-xl border border-slate-200 bg-white py-16">
                        <Spinner label="Wczytywanie zgłoszeń…" />
                    </div>
                )}

                {isError && (
                    <div
                        role="alert"
                        className="space-y-3 rounded-xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-900"
                    >
                        <p className="font-medium">
                            Wystąpił błąd podczas pobierania listy zgłoszeń.
                        </p>
                        <Button variant="secondary" size="sm" onClick={() => void refetch()}>
                            Spróbuj ponownie
                        </Button>
                    </div>
                )}

                {!isLoading && !isError && (
                    <div
                        className={`grid gap-4 ${
                            list.selectedNumer ? 'lg:grid-cols-12' : 'grid-cols-1'
                        }`}
                    >
                        <div className={list.selectedNumer ? 'lg:col-span-7' : 'col-span-1'}>
                            {list.widok === 'tabela' ? (
                                <ReportsTable
                                    zgloszenia={zgloszenia}
                                    selectedNumer={list.selectedNumer}
                                    onSelect={(numer) => list.selectZgloszenie(numer)}
                                />
                            ) : (
                                <ReportsMap
                                    zgloszenia={zgloszenia}
                                    externalLayer={{ komunikaty }}
                                    selectedNumer={list.selectedNumer}
                                    onSelect={(numer) => list.selectZgloszenie(numer)}
                                />
                            )}
                        </div>

                        {list.selectedNumer && (
                            <div className="lg:col-span-5">
                                <ReportPanel
                                    numer={list.selectedNumer}
                                    onClose={() => list.selectZgloszenie(undefined)}
                                    onSelectZgloszenie={(numer) => list.selectZgloszenie(numer)}
                                />
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
}