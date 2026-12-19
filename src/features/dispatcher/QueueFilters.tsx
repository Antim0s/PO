import {
    PRIORYTETY_ZGLOSZENIA,
    STATUSY_ZGLOSZENIA,
    type PriorytetZgloszenia,
    type StatusZgloszenia,
} from '../../domain/enums';
import type { KategoriaUsterki } from '../../domain/types';
import {
    PRIORYTET_ZGLOSZENIA_META,
    STATUS_ZGLOSZENIA_META,
} from '../../i18n/labels';
import { Button } from '../../shared/ui/Button';
import { Select } from '../../shared/ui/Select';

export interface StatusFilterConfig {
    selected: readonly StatusZgloszenia[];
    onToggle: (status: StatusZgloszenia) => void;
}

export interface QueueFiltersProps {
    q: string;
    onQChange: (value: string) => void;
    priorytety: readonly PriorytetZgloszenia[];
    onTogglePriorytet: (priorytet: PriorytetZgloszenia) => void;
    kategoriaKod: string;
    onKategoriaChange: (kod: string) => void;
    kategorie: readonly KategoriaUsterki[];
    statusFilter?: StatusFilterConfig;
    onClearFilters: () => void;
}

export function QueueFilters({
                                 q,
                                 onQChange,
                                 priorytety,
                                 onTogglePriorytet,
                                 kategoriaKod,
                                 onKategoriaChange,
                                 kategorie,
                                 statusFilter,
                                 onClearFilters,
                             }: QueueFiltersProps) {
    const kategoriaOptions = kategorie
        .filter((k) => k.czyAktywna)
        .map((k) => ({ value: k.kodKategorii, label: k.nazwa }));

    const hasActiveFilters =
        q.trim().length > 0 ||
        priorytety.length > 0 ||
        kategoriaKod.length > 0 ||
        (statusFilter !== undefined && statusFilter.selected.length > 0);

    return (
        <section
            aria-label="Filtry listy zgłoszeń"
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
        >
            <div className="grid gap-3 md:grid-cols-12">
                <div className="md:col-span-5">
                    <label htmlFor="filter-q" className="sr-only">
                        Szukaj zgłoszenia
                    </label>
                    <input
                        id="filter-q"
                        type="search"
                        value={q}
                        onChange={(event) => onQChange(event.target.value)}
                        placeholder="Szukaj po numerze, tytule lub adresie…"
                        className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                </div>

                <div className="md:col-span-4">
                    <label htmlFor="filter-kategoria" className="sr-only">
                        Kategoria usterki
                    </label>
                    <Select
                        id="filter-kategoria"
                        placeholder="Wszystkie kategorie"
                        options={kategoriaOptions}
                        value={kategoriaKod}
                        onChange={(event) => onKategoriaChange(event.target.value)}
                    />
                </div>

                <div className="flex items-center justify-end md:col-span-3">
                    {hasActiveFilters && (
                        <Button variant="ghost" size="sm" onClick={onClearFilters}>
                            Wyczyść filtry
                        </Button>
                    )}
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Priorytet:</span>
                {PRIORYTETY_ZGLOSZENIA.map((priorytet) => {
                    const active = priorytety.includes(priorytet);
                    return (
                        <button
                            key={priorytet}
                            type="button"
                            onClick={() => onTogglePriorytet(priorytet)}
                            aria-pressed={active}
                            className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                                active
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                        >
                            {PRIORYTET_ZGLOSZENIA_META[priorytet].label}
                        </button>
                    );
                })}
            </div>

            {statusFilter && (
                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                    <span className="text-xs font-medium text-slate-500">Statusy:</span>
                    {STATUSY_ZGLOSZENIA.map((status) => {
                        const active = statusFilter.selected.includes(status);
                        return (
                            <button
                                key={status}
                                type="button"
                                onClick={() => statusFilter.onToggle(status)}
                                aria-pressed={active}
                                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                                    active
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                            >
                                {STATUS_ZGLOSZENIA_META[status].label}
                            </button>
                        );
                    })}
                </div>
            )}
        </section>
    );
}