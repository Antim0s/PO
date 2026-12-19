import type { ZgloszenieDto } from '../../../domain/types';
import {
    RODZAJ_MEDIOW_META,
    TYP_KOMUNIKATU_META,
} from '../../../i18n/labels';
import { EnumBadge } from '../../../shared/ui/Badge';
import { formatDateTimePl } from '../../../shared/utils/dateFormat';

export interface ReportRelationsProps {
    zgloszenie: ZgloszenieDto;
    onSelectZgloszenie: (numer: string) => void;
}

export function ReportRelations({
                                    zgloszenie,
                                    onSelectZgloszenie,
                                }: ReportRelationsProps) {
    const hasAnyRelation =
        Boolean(zgloszenie.przypisanaJednostka) ||
        Boolean(zgloszenie.powiazanyKomunikat) ||
        Boolean(zgloszenie.zgloszenieGlowneNumer) ||
        zgloszenie.duplikatyNumery.length > 0;

    if (!hasAnyRelation) {
        return null;
    }

    const komunikat = zgloszenie.powiazanyKomunikat;

    return (
        <section
            aria-label="Powiązania zgłoszenia"
            className="space-y-2.5 rounded-lg border border-slate-200 p-3 text-xs"
        >
            <h3 className="font-semibold uppercase tracking-wider text-slate-600">
                Powiązania
            </h3>

            {zgloszenie.przypisanaJednostka && (
                <div>
                    <span className="text-slate-500">Jednostka odpowiedzialna: </span>
                    <span className="font-semibold text-slate-900">
            {zgloszenie.przypisanaJednostka.skrotNazwy} –{' '}
                        {zgloszenie.przypisanaJednostka.nazwaJednostki}
          </span>
                </div>
            )}

            {komunikat && (
                <div className="space-y-1 rounded-md border border-slate-200 bg-slate-50 p-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-slate-900">
              Komunikat zewnętrzny: {komunikat.dostawca}
            </span>
                        <EnumBadge meta={TYP_KOMUNIKATU_META[komunikat.typKomunikatu]} />
                        <EnumBadge meta={RODZAJ_MEDIOW_META[komunikat.rodzajMediow]} />
                    </div>
                    <p className="font-medium text-slate-800">{komunikat.tytul}</p>
                    <p className="text-[11px] text-slate-500">
                        Okres: {formatDateTimePl(komunikat.dataRozpoczecia)} –{' '}
                        {komunikat.planowanaDataZakonczenia
                            ? formatDateTimePl(komunikat.planowanaDataZakonczenia)
                            : 'do odwołania'}
                    </p>
                </div>
            )}

            {zgloszenie.zgloszenieGlowneNumer && (
                <div>
                    <span className="text-slate-500">Zgłoszenie główne: </span>
                    <button
                        type="button"
                        onClick={() => {
                            if (zgloszenie.zgloszenieGlowneNumer) {
                                onSelectZgloszenie(zgloszenie.zgloszenieGlowneNumer);
                            }
                        }}
                        className="font-mono font-semibold text-blue-700 underline hover:text-blue-900"
                    >
                        {zgloszenie.zgloszenieGlowneNumer}
                    </button>
                </div>
            )}

            {zgloszenie.duplikatyNumery.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-slate-500">Powiązane duplikaty:</span>
                    {zgloszenie.duplikatyNumery.map((dupNumer) => (
                        <button
                            key={dupNumer}
                            type="button"
                            onClick={() => onSelectZgloszenie(dupNumer)}
                            className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-blue-700 hover:bg-slate-200"
                        >
                            {dupNumer}
                        </button>
                    ))}
                </div>
            )}
        </section>
    );
}