import { useZrodla } from '../../api/hooks';
import {
    RODZAJ_MEDIOW_META,
    STATUS_ZRODLA_META,
} from '../../i18n/labels';
import { EnumBadge } from '../../shared/ui/Badge';
import { formatDateTimePl } from '../../shared/utils/dateFormat';

export function ExternalSourcesBar() {
    const { data: zrodla = [], isLoading } = useZrodla();

    if (isLoading || zrodla.length === 0) {
        return null;
    }

    return (
        <section
            aria-label="Status zewnętrznych źródeł danych"
            className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs shadow-2xs"
        >
      <span className="font-semibold text-slate-700">
        Integracje zewnętrzne:
      </span>
            {zrodla.map((zrodlo) => (
                <div
                    key={zrodlo.nazwaDostawcy}
                    className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1"
                >
          <span className="font-medium text-slate-800">
            {zrodlo.nazwaDostawcy}
          </span>
                    <span className="text-slate-400">
            ({RODZAJ_MEDIOW_META[zrodlo.obslugiwaneMedium].label})
          </span>
                    <EnumBadge meta={STATUS_ZRODLA_META[zrodlo.statusPolaczenia]} />
                    <span className="text-[11px] text-slate-500">
            synchr. {formatDateTimePl(zrodlo.dataOstatniejUdanejSynchronizacji)}
          </span>
                </div>
            ))}
        </section>
    );
}