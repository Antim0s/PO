import type { ZgloszenieDto } from '../../domain/types';
import {
    PRIORYTET_ZGLOSZENIA_META,
    STATUS_ZGLOSZENIA_META,
} from '../../i18n/labels';
import { EnumBadge } from '../../shared/ui/Badge';
import { formatDateTimePl } from '../../shared/utils/dateFormat';

export interface ReportsTableProps {
    zgloszenia: readonly ZgloszenieDto[];
    selectedNumer?: string;
    onSelect: (numer: string) => void;
    emptyMessage?: string;
}

export function ReportsTable({
                                 zgloszenia,
                                 selectedNumer,
                                 onSelect,
                                 emptyMessage = 'Brak zgłoszeń spełniających wybrane kryteria.',
                             }: ReportsTableProps) {
    if (zgloszenia.length === 0) {
        return (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                {emptyMessage}
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <tr>
                        <th scope="col" className="px-4 py-3">
                            Numer
                        </th>
                        <th scope="col" className="px-4 py-3">
                            Tytuł i lokalizacja
                        </th>
                        <th scope="col" className="px-4 py-3">
                            Kategoria
                        </th>
                        <th scope="col" className="px-4 py-3">
                            Priorytet
                        </th>
                        <th scope="col" className="px-4 py-3">
                            Status
                        </th>
                        <th scope="col" className="px-4 py-3 text-center">
                            Kolizja
                        </th>
                        <th scope="col" className="px-4 py-3 text-right">
                            Waga
                        </th>
                        <th scope="col" className="px-4 py-3">
                            Data zgłoszenia
                        </th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                    {zgloszenia.map((z) => {
                        const isSelected = z.numerReferencyjny === selectedNumer;
                        return (
                            <tr
                                key={z.numerReferencyjny}
                                onClick={() => onSelect(z.numerReferencyjny)}
                                aria-selected={isSelected}
                                className={`cursor-pointer transition-colors ${
                                    isSelected
                                        ? 'bg-blue-50/80 hover:bg-blue-50'
                                        : 'hover:bg-slate-50'
                                }`}
                            >
                                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                                    {z.numerReferencyjny}
                                </td>
                                <td className="px-4 py-3">
                                    <div className="font-medium text-slate-900">{z.tytul}</div>
                                    {z.lokalizacja.adresTekstowy && (
                                        <div className="mt-0.5 text-xs text-slate-500">
                                            {z.lokalizacja.adresTekstowy}
                                        </div>
                                    )}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                                    {z.kategoria.nazwa}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3">
                                    <EnumBadge meta={PRIORYTET_ZGLOSZENIA_META[z.priorytet]} />
                                </td>
                                <td className="whitespace-nowrap px-4 py-3">
                                    <EnumBadge meta={STATUS_ZGLOSZENIA_META[z.aktualnyStatus]} />
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-center">
                                    {z.flagaKolizjiZPlanowanymWylaczeniem ? (
                                        <span
                                            title="Kolizja z planowanym wyłączeniem"
                                            aria-label="Kolizja z planowanym wyłączeniem"
                                            className="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800"
                                        >
                        ⚠ Tak
                      </span>
                                    ) : (
                                        <span className="text-slate-400">—</span>
                                    )}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-700">
                                    {z.wagaWiarygodnosci}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                                    {formatDateTimePl(z.dataUtworzenia)}
                                </td>
                            </tr>
                        );
                    })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}