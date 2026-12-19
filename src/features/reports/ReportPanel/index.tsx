import { useMemo, useState } from 'react';
import { useZgloszenie } from '../../../api/hooks';
import type { StatusZgloszenia } from '../../../domain/enums';
import {
    getAvailableReportActions,
    type ReportActionDescriptor,
} from '../../../domain/rules/reportActions';
import { POZIOM_WERYFIKACJI_META } from '../../../i18n/labels';
import { useSession } from '../../../session/SessionContext';
import { Button } from '../../../shared/ui/Button';
import { Spinner } from '../../../shared/ui/Spinner';
import { formatDateTimePl } from '../../../shared/utils/dateFormat';
import { ChangeStatusDialog } from '../ChangeStatusDialog';
import { LinkExternalDialog } from '../LinkExternalDialog';
import { ResidentPreviewModal } from '../ResidentPreviewModal';
import { StatusHistory } from '../StatusHistory';
import { ReportActions } from './ReportActions';
import { ReportHeader } from './ReportHeader';
import { ReportRelations } from './ReportRelations';

export interface ReportPanelProps {
    numer: string;
    onClose: () => void;
    onSelectZgloszenie: (numer: string) => void;
}

export function ReportPanel({
                                numer,
                                onClose,
                                onSelectZgloszenie,
                            }: ReportPanelProps) {
    const { aktor } = useSession();
    const { data: zgloszenie, isLoading, isError, refetch } = useZgloszenie(numer);
    const [statusDialog, setStatusDialog] = useState<{
        open: boolean;
        presetStatus?: StatusZgloszenia;
    }>({ open: false });
    const [linkExternalOpen, setLinkExternalOpen] = useState(false);
    const [residentPreviewOpen, setResidentPreviewOpen] = useState(false);

    const actions = useMemo(
        () => (zgloszenie ? getAvailableReportActions(aktor, zgloszenie) : []),
        [aktor, zgloszenie],
    );

    const handleActionTrigger = (action: ReportActionDescriptor) => {
        if (action.kind === 'status') {
            setStatusDialog({ open: true, presetStatus: action.presetStatus });
            return;
        }
        if (action.kind === 'link-external') {
            setLinkExternalOpen(true);
        }
    };

    if (isLoading) {
        return (
            <aside
                aria-label="Szczegóły zgłoszenia"
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs"
            >
                <Spinner label="Wczytywanie karty zgłoszenia…" />
            </aside>
        );
    }

    if (isError || !zgloszenie) {
        return (
            <aside
                aria-label="Szczegóły zgłoszenia"
                className="space-y-3 rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-900"
            >
                <p className="font-medium">
                    Nie udało się pobrać szczegółów zgłoszenia {numer}.
                </p>
                <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => void refetch()}>
                        Ponów
                    </Button>
                    <Button variant="ghost" size="sm" onClick={onClose}>
                        Zamknij
                    </Button>
                </div>
            </aside>
        );
    }

    return (
        <aside
            aria-label="Szczegóły zgłoszenia"
            className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
        >
            <ReportHeader
                zgloszenie={zgloszenie}
                onClose={onClose}
                onSelectZgloszenie={onSelectZgloszenie}
            />

            <ReportActions actions={actions} onTrigger={handleActionTrigger} />

            <section className="space-y-2.5">
                <h2 className="text-lg font-bold text-slate-900">{zgloszenie.tytul}</h2>
                <p className="text-sm leading-relaxed text-slate-700">
                    {zgloszenie.opis}
                </p>

                <dl className="grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-3 text-xs sm:grid-cols-2">
                    <div>
                        <dt className="text-slate-500">Kategoria</dt>
                        <dd className="font-medium text-slate-900">
                            {zgloszenie.kategoria.nazwa}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-slate-500">Data zgłoszenia</dt>
                        <dd className="font-medium text-slate-900">
                            {formatDateTimePl(zgloszenie.dataUtworzenia)}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-slate-500">Zgłaszający</dt>
                        <dd className="font-medium text-slate-900">
                            {zgloszenie.autor.email}
                        </dd>
                        <dd className="text-[11px] text-slate-500">
                            {POZIOM_WERYFIKACJI_META[zgloszenie.autor.poziomWeryfikacji].label}
                        </dd>
                        {(zgloszenie.autor.licznikOdrzuconychSpam ?? 0) > 0 && (
                            <dd className="text-[11px] font-medium text-rose-700">
                                Odrzucone jako spam: {zgloszenie.autor.licznikOdrzuconychSpam}
                                {zgloszenie.autor.statusKonta === 'ZABLOKOWANE'
                                    ? ' (konto zablokowane)'
                                    : ''}
                            </dd>
                        )}
                    </div>
                    <div>
                        <dt className="text-slate-500">Poparcia mieszkańców</dt>
                        <dd className="font-medium text-slate-900">
                            {zgloszenie.poparcia.length}
                        </dd>
                    </div>
                    <div className="sm:col-span-2">
                        <dt className="text-slate-500">Lokalizacja</dt>
                        <dd className="font-medium text-slate-900">
                            {zgloszenie.lokalizacja.adresTekstowy ?? 'Brak opisu adresu'}
                        </dd>
                        <dd className="font-mono text-[11px] text-slate-500">
                            {zgloszenie.lokalizacja.szerokoscGeograficzna.toFixed(5)},{' '}
                            {zgloszenie.lokalizacja.dlugoscGeograficzna.toFixed(5)}
                        </dd>
                    </div>
                </dl>
            </section>

            {zgloszenie.zdjecia.length > 0 && (
                <section aria-label="Załączone zdjęcia" className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                        Dokumentacja zdjęciowa ({zgloszenie.zdjecia.length}/3)
                    </h3>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        {zgloszenie.zdjecia.slice(0, 3).map((zdjecie) => (
                            <figure
                                key={zdjecie.sciezkaPliku}
                                className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
                            >
                                <img
                                    src={zdjecie.sciezkaPliku}
                                    alt={
                                        zdjecie.opisAlternatywny ??
                                        `Zdjęcie do zgłoszenia ${zgloszenie.numerReferencyjny}`
                                    }
                                    className="h-28 w-full object-cover"
                                />
                            </figure>
                        ))}
                    </div>
                </section>
            )}

            <ReportRelations
                zgloszenie={zgloszenie}
                onSelectZgloszenie={onSelectZgloszenie}
            />

            <div className="space-y-2">
                <div className="flex justify-end">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setResidentPreviewOpen(true)}
                    >
                        Podgląd mieszkańca
                    </Button>
                </div>
                <StatusHistory historia={zgloszenie.historiaZmian} />
            </div>

            {statusDialog.open && (
                <ChangeStatusDialog
                    key={`${zgloszenie.numerReferencyjny}-${statusDialog.presetStatus ?? 'manual'}`}
                    open={statusDialog.open}
                    onClose={() => setStatusDialog({ open: false })}
                    zgloszenie={zgloszenie}
                    presetStatus={statusDialog.presetStatus}
                />
            )}

            {linkExternalOpen && (
                <LinkExternalDialog
                    key={zgloszenie.numerReferencyjny}
                    open={linkExternalOpen}
                    onClose={() => setLinkExternalOpen(false)}
                    zgloszenie={zgloszenie}
                />
            )}

            {residentPreviewOpen && (
                <ResidentPreviewModal
                    open={residentPreviewOpen}
                    onClose={() => setResidentPreviewOpen(false)}
                    zgloszenie={zgloszenie}
                />
            )}
        </aside>
    );
}