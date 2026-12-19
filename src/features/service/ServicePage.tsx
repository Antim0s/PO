import { useMemo, useState } from 'react';
import { useKategorie, useZgloszenia } from '../../api/hooks';
import type { StatusZgloszenia } from '../../domain/enums';
import { sortReportsByPriority } from '../../domain/rules/reportSorting';
import { useSession } from '../../session/SessionContext';
import { Button } from '../../shared/ui/Button';
import { Spinner } from '../../shared/ui/Spinner';
import { TopBar } from '../../shared/ui/TopBar';
import { QueueFilters } from '../dispatcher/QueueFilters';
import { ReportPanel } from '../reports/ReportPanel';
import { ReportsMap } from '../reports/ReportsMap';
import { ReportsTable } from '../reports/ReportsTable';
import { useReportsListState } from '../reports/useReportsListState';

const ACTIVE_SERVICE_STATUSES: StatusZgloszenia[] = [
    'PRZYJETE_DO_REALIZACJI',
    'W_TRAKCIE_NAPRAWY',
];

const ALL_SERVICE_STATUSES: StatusZgloszenia[] = [
    'PRZYJETE_DO_REALIZACJI',
    'W_TRAKCIE_NAPRAWY',
    'ROZWIAZANE',
];

export function ServicePage() {
    const { pracownik, aktor } = useSession();
    const list = useReportsListState();
    const [showResolved, setShowResolved] = useState(false);

    const statusy = showResolved
        ? ALL_SERVICE_STATUSES
        : ACTIVE_SERVICE_STATUSES;

    const { data: kategorie = [] } = useKategorie();
    const {
        data: surowaLista = [],
        isLoading,
        isError,
        refetch,
    } = useZgloszenia(
        {
            statusy,
            ...(list.priorytety.length > 0 ? { priorytety: list.priorytety } : {}),
            ...(list.kategoriaKod ? { kategoriaKod: list.kategoriaKod } : {}),
            ...(list.q.trim() ? { q: list.q.trim() } : {}),
        },
        aktor ?? undefined,
    );

    const zgloszenia = useMemo(
        () => sortReportsByPriority(surowaLista),
        [surowaLista],
    );

    return (
        <div className="min-h-screen flex flex-col bg-slate-50">
            <TopBar />

            <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-4 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">
                            Panel Przedstawiciela służb
                        </h1>
                        <p className="text-xs text-slate-600">
                            Zgłoszenia przypisane do jednostki{' '}
                            <span className="font-semibold text-slate-800">
                {pracownik?.jednostkaMacierzystaSkrot ?? '—'}
              </span>
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs">
                            <input
                                type="checkbox"
                                checked={showResolved}
                                onChange={(event) => setShowResolved(event.target.checked)}
                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                            />
                            Pokaż rozwiązane
                        </label>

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

                <QueueFilters
                    q={list.q}
                    onQChange={list.setQ}
                    priorytety={list.priorytety}
                    onTogglePriorytet={list.togglePriorytet}
                    kategoriaKod={list.kategoriaKod}
                    onKategoriaChange={list.setKategoriaKod}
                    kategorie={kategorie}
                    onClearFilters={list.clearBaseFilters}
                />

                {isLoading && (
                    <div className="flex justify-center rounded-xl border border-slate-200 bg-white py-16">
                        <Spinner label="Wczytywanie zgłoszeń jednostki…" />
                    </div>
                )}

                {isError && (
                    <div
                        role="alert"
                        className="space-y-3 rounded-xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-900"
                    >
                        <p className="font-medium">
                            Wystąpił błąd podczas pobierania zgłoszeń jednostki.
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
                                    emptyMessage="Brak aktywnych zgłoszeń przypisanych do Twojej jednostki."
                                />
                            ) : (
                                <ReportsMap
                                    zgloszenia={zgloszenia}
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