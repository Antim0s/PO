import { useMemo } from 'react';
import type { WpisHistoriiStatusu } from '../../domain/types';
import { STATUS_ZGLOSZENIA_META } from '../../i18n/labels';
import { EnumBadge } from '../../shared/ui/Badge';
import { formatDateTimePl } from '../../shared/utils/dateFormat';

export interface StatusHistoryProps {
    historia: readonly WpisHistoriiStatusu[];
}

export function StatusHistory({ historia }: StatusHistoryProps) {
    const posortowana = useMemo(
        () =>
            [...historia].sort(
                (a, b) => Date.parse(b.dataZmiany) - Date.parse(a.dataZmiany),
            ),
        [historia],
    );

    return (
        <section aria-labelledby="history-heading" className="space-y-3">
            <h3
                id="history-heading"
                className="text-sm font-semibold uppercase tracking-wider text-slate-700"
            >
                Historia statusów ({posortowana.length})
            </h3>

            <ol className="relative space-y-4 border-l-2 border-slate-200 pl-4">
                {posortowana.map((wpis, index) => (
                    <li
                        key={`${wpis.dataZmiany}-${wpis.status}-${index}`}
                        className="relative space-y-1.5"
                    >
            <span
                aria-hidden="true"
                className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-600"
            />

                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5">
                                <EnumBadge meta={STATUS_ZGLOSZENIA_META[wpis.status]} />
                                {wpis.czyOdrzuconeJakoSpam && (
                                    <span className="text-[11px] font-semibold text-rose-700">
                                        spam
                                    </span>
                                )}
                            </span>
                            <time
                                dateTime={wpis.dataZmiany}
                                className="text-xs text-slate-500"
                            >
                                {formatDateTimePl(wpis.dataZmiany)}
                            </time>
                        </div>

                        <p className="text-xs text-slate-600">
                            Operator:{' '}
                            <span className="font-medium text-slate-800">
                {wpis.operatorZmianyEmail ?? 'System'}
              </span>
                        </p>

                        {wpis.komentarzPubliczny && (
                            <div className="rounded-lg border border-blue-100 bg-blue-50/70 p-2.5 text-xs text-slate-800">
                                <div className="mb-0.5 font-semibold text-blue-800">
                                    Widoczny dla zgłaszającego
                                </div>
                                <p className="leading-relaxed">{wpis.komentarzPubliczny}</p>
                            </div>
                        )}

                        {wpis.notatkaWewnetrzna && (
                            <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-2.5 text-xs text-slate-800">
                                <div className="mb-0.5 flex items-center gap-1 font-semibold text-amber-900">
                                    <span aria-hidden="true">🔒</span>
                                    <span>Wewnętrzna</span>
                                </div>
                                <p className="leading-relaxed">{wpis.notatkaWewnetrzna}</p>
                            </div>
                        )}
                    </li>
                ))}
            </ol>
        </section>
    );
}