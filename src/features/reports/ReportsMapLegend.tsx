import type { PriorytetZgloszenia, RodzajMediow } from '../../domain/enums';
import {
    PRIORYTET_ZGLOSZENIA_META,
    RODZAJ_MEDIOW_META,
} from '../../i18n/labels';
import { MEDIA_ICON_CONFIG, PRIORITY_PIN_COLORS } from './mapIcons';

export interface ReportsMapLegendProps {
    reportsCount: number;
    showReportsLayer: boolean;
    onToggleReportsLayer: (visible: boolean) => void;
    externalLayer?: {
        activeCount: number;
        visible: boolean;
        onToggle: (visible: boolean) => void;
    };
}

export function ReportsMapLegend({
                                     reportsCount,
                                     showReportsLayer,
                                     onToggleReportsLayer,
                                     externalLayer,
                                 }: ReportsMapLegendProps) {
    return (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
            {externalLayer && (
                <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 pb-2">
                    <span className="font-semibold text-slate-800">Warstwy mapy:</span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                        <input
                            type="checkbox"
                            checked={showReportsLayer}
                            onChange={(e) => onToggleReportsLayer(e.target.checked)}
                            className="rounded border-slate-300 text-blue-600"
                        />
                        Zgłoszenia ({reportsCount})
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                        <input
                            type="checkbox"
                            checked={externalLayer.visible}
                            onChange={(e) => externalLayer.onToggle(e.target.checked)}
                            className="rounded border-slate-300 text-blue-600"
                        />
                        Komunikaty zewnętrzne ({externalLayer.activeCount})
                    </label>
                </div>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <span className="font-semibold text-slate-800">
          Zgłoszenia (okrągłe):
        </span>
                {(Object.keys(PRIORITY_PIN_COLORS) as PriorytetZgloszenia[]).map(
                    (priorytet) => (
                        <span key={priorytet} className="inline-flex items-center gap-1.5">
              <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 rounded-full border border-white shadow-2xs"
                  style={{ backgroundColor: PRIORITY_PIN_COLORS[priorytet] }}
              />
                            {PRIORYTET_ZGLOSZENIA_META[priorytet].label}
            </span>
                    ),
                )}
            </div>

            {externalLayer && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="font-semibold text-slate-800">
            Komunikaty (kwadratowe + zasięg):
          </span>
                    {(Object.keys(MEDIA_ICON_CONFIG) as RodzajMediow[]).map((medium) => (
                        <span key={medium} className="inline-flex items-center gap-1">
              <span
                  aria-hidden="true"
                  className="inline-flex h-4 w-4 items-center justify-center rounded-[4px] border text-[10px]"
                  style={{
                      backgroundColor: MEDIA_ICON_CONFIG[medium].bg,
                      borderColor: MEDIA_ICON_CONFIG[medium].border,
                  }}
              >
                {MEDIA_ICON_CONFIG[medium].symbol}
              </span>
                            {RODZAJ_MEDIOW_META[medium].label}
            </span>
                    ))}
                </div>
            )}
        </div>
    );
}