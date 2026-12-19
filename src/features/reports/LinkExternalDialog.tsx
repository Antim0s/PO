import type { ZgloszenieDto } from '../../domain/types';
import { RODZAJ_MEDIOW_META, TYP_KOMUNIKATU_META } from '../../i18n/labels';
import { Badge, EnumBadge } from '../../shared/ui/Badge';
import { Button } from '../../shared/ui/Button';
import { Modal } from '../../shared/ui/Modal';
import { Spinner } from '../../shared/ui/Spinner';
import { formatDateTimePl } from '../../shared/utils/dateFormat';
import { useLinkExternalDialog } from './useLinkExternalDialog';

export interface LinkExternalDialogProps {
    open: boolean;
    onClose: () => void;
    zgloszenie: ZgloszenieDto;
}

export function LinkExternalDialog({
                                       open,
                                       onClose,
                                       zgloszenie,
                                   }: LinkExternalDialogProps) {
    const dialog = useLinkExternalDialog({
        open,
        zgloszenie,
        onSuccess: onClose,
    });

    return (
        <Modal
            open={open}
            onClose={onClose}
            maxWidthClass="max-w-2xl"
            title={`Powiąż z komunikatem zewnętrznym: ${zgloszenie.numerReferencyjny}`}
            footer={
                <>
                    <Button
                        variant="secondary"
                        onClick={onClose}
                        disabled={dialog.isPending}
                    >
                        Anuluj
                    </Button>
                    <Button
                        onClick={dialog.submit}
                        disabled={
                            !dialog.selectedId ||
                            dialog.kandydaci.length === 0 ||
                            dialog.isPending
                        }
                    >
                        {dialog.isPending ? 'Wiązanie…' : 'Powiąż'}
                    </Button>
                </>
            }
        >
            <div className="space-y-4">
                <p className="text-xs text-slate-600">
                    Aktywne komunikaty operatorów sieciowych obejmujące swoim promieniem
                    lokalizację zgłoszenia:
                </p>

                {dialog.submitError && (
                    <div
                        role="alert"
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
                    >
                        {dialog.submitError}
                    </div>
                )}

                {dialog.isLoading && (
                    <div className="flex justify-center py-8">
                        <Spinner label="Wyszukiwanie aktywnych komunikatów w zasięgu…" />
                    </div>
                )}

                {dialog.isError && (
                    <div
                        role="alert"
                        className="space-y-2 rounded-lg border border-rose-200 bg-rose-50 p-4 text-center text-xs text-rose-900"
                    >
                        <p>Nie udało się pobrać listy komunikatów w zasięgu.</p>
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void dialog.refetch()}
                        >
                            Spróbuj ponownie
                        </Button>
                    </div>
                )}

                {!dialog.isLoading &&
                    !dialog.isError &&
                    dialog.kandydaci.length === 0 && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
                            Brak aktywnych komunikatów w zasięgu
                        </div>
                    )}

                {!dialog.isLoading &&
                    !dialog.isError &&
                    dialog.kandydaci.length > 0 && (
                        <div
                            role="radiogroup"
                            aria-label="Komunikaty w zasięgu"
                            className="space-y-2.5"
                        >
                            {dialog.kandydaci.map(
                                ({ komunikat, odlegloscMetry, zgodnyRodzajMediow }) => {
                                    const checked =
                                        dialog.selectedId === komunikat.idZewnetrzneDostawcy;
                                    return (
                                        <label
                                            key={komunikat.idZewnetrzneDostawcy}
                                            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                                                checked
                                                    ? 'border-blue-600 bg-blue-50/50'
                                                    : 'border-slate-200 bg-white hover:bg-slate-50'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="komunikat-zewnetrzny"
                                                value={komunikat.idZewnetrzneDostawcy}
                                                checked={checked}
                                                onChange={() =>
                                                    dialog.setSelectedId(komunikat.idZewnetrzneDostawcy)
                                                }
                                                className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-600"
                                            />

                                            <div className="flex-1 space-y-1.5 text-xs">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-slate-900">
                            {komunikat.dostawca}
                          </span>
                                                    <span className="font-mono text-[11px] font-semibold text-slate-600">
                            Odległość: {Math.round(odlegloscMetry)} m (zasięg{' '}
                                                        {komunikat.promienMetrow} m)
                          </span>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <EnumBadge
                                                        meta={TYP_KOMUNIKATU_META[komunikat.typKomunikatu]}
                                                    />
                                                    <EnumBadge
                                                        meta={RODZAJ_MEDIOW_META[komunikat.rodzajMediow]}
                                                    />
                                                    {zgodnyRodzajMediow && (
                                                        <Badge tone="emerald">Zgodny rodzaj mediów</Badge>
                                                    )}
                                                </div>

                                                <p className="font-semibold text-slate-800">
                                                    {komunikat.tytul}
                                                </p>
                                                <p className="leading-relaxed text-slate-600">
                                                    {komunikat.trescKomunikatu}
                                                </p>
                                                <p className="text-[11px] text-slate-500">
                                                    Okres: {formatDateTimePl(komunikat.dataRozpoczecia)} –{' '}
                                                    {komunikat.planowanaDataZakonczenia
                                                        ? formatDateTimePl(
                                                            komunikat.planowanaDataZakonczenia,
                                                        )
                                                        : 'do odwołania'}
                                                </p>
                                            </div>
                                        </label>
                                    );
                                },
                            )}
                        </div>
                    )}
            </div>
        </Modal>
    );
}