import { isReadOnly } from '../../../domain/selectors';
import type { ZgloszenieDto } from '../../../domain/types';
import {
    PRIORYTET_ZGLOSZENIA_META,
    STATUS_ZGLOSZENIA_META,
} from '../../../i18n/labels';
import { Badge, EnumBadge } from '../../../shared/ui/Badge';

export interface ReportHeaderProps {
    zgloszenie: ZgloszenieDto;
    onClose: () => void;
    onSelectZgloszenie: (numer: string) => void;
}

export function ReportHeader({
                                 zgloszenie,
                                 onClose,
                                 onSelectZgloszenie,
                             }: ReportHeaderProps) {
    const readOnly = isReadOnly(zgloszenie);

    return (
        <header className="space-y-3 border-b border-slate-200 pb-4">
            <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-slate-600">
              {zgloszenie.numerReferencyjny}
            </span>
                        <EnumBadge
                            meta={STATUS_ZGLOSZENIA_META[zgloszenie.aktualnyStatus]}
                        />
                        <EnumBadge
                            meta={PRIORYTET_ZGLOSZENIA_META[zgloszenie.priorytet]}
                        />
                        <Badge tone="slate">
                            Waga wiarygodności: {zgloszenie.wagaWiarygodnosci}
                        </Badge>
                        {zgloszenie.sugerowanyPriorytet !== zgloszenie.priorytet && (
                            <Badge tone="slate">
                                Sugerowany:{' '}
                                {PRIORYTET_ZGLOSZENIA_META[zgloszenie.sugerowanyPriorytet].label}
                            </Badge>
                        )}
                        {zgloszenie.lokalizacja.promienMetrow ? (
                            <Badge tone="slate">
                                Obszar: ok. {zgloszenie.lokalizacja.promienMetrow} m
                            </Badge>
                        ) : null}
                    </div>

                    {zgloszenie.flagaKolizjiZPlanowanymWylaczeniem && (
                        <div>
                            <Badge tone="amber">
                                ⚠ Kolizja z planowanym wyłączeniem mediów
                            </Badge>
                        </div>
                    )}
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Zamknij panel zgłoszenia"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                    ✕
                </button>
            </div>

            {readOnly && (
                <div
                    role="note"
                    className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-xs text-slate-800"
                >
                    Duplikat zgłoszenia{' '}
                    {zgloszenie.zgloszenieGlowneNumer ? (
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
                    ) : (
                        'głównego'
                    )}
                    , tylko do odczytu.
                </div>
            )}
        </header>
    );
}