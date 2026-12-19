import { useMemo } from 'react';
import { redactForResident } from '../../domain/rules/history';
import type { ZgloszenieDto } from '../../domain/types';
import { STATUS_ZGLOSZENIA_META } from '../../i18n/labels';
import { EnumBadge } from '../../shared/ui/Badge';
import { Button } from '../../shared/ui/Button';
import { Modal } from '../../shared/ui/Modal';
import { formatDateTimePl } from '../../shared/utils/dateFormat';

export interface ResidentPreviewModalProps {
    open: boolean;
    onClose: () => void;
    zgloszenie: ZgloszenieDto;
}

export function ResidentPreviewModal({
                                         open,
                                         onClose,
                                         zgloszenie,
                                     }: ResidentPreviewModalProps) {
    const historiaMieszkanca = useMemo(
        () =>
            [...redactForResident(zgloszenie.historiaZmian)].sort(
                (a, b) => Date.parse(b.dataZmiany) - Date.parse(a.dataZmiany),
            ),
        [zgloszenie.historiaZmian],
    );

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Podgląd mieszkańca: ${zgloszenie.numerReferencyjny}`}
            footer={
                <Button variant="secondary" onClick={onClose}>
                    Zamknij
                </Button>
            }
        >
            <div className="space-y-4 text-xs">
                <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-blue-900">
                    Symulacja widoku udostępnianego zgłaszającemu mieszkańcowi. Wszystkie
                    notatki wewnętrzne zostały automatycznie odfiltrowane.
                </p>

                <div className="space-y-2">
                    <h3 className="font-semibold uppercase tracking-wider text-slate-600">
                        Publiczna oś czasu sprawy ({historiaMieszkanca.length})
                    </h3>

                    <ol className="space-y-2.5 border-l-2 border-slate-200 pl-4">
                        {historiaMieszkanca.map((wpis, idx) => (
                            <li
                                key={`${wpis.dataZmiany}-${wpis.status}-${idx}`}
                                className="space-y-1"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <EnumBadge meta={STATUS_ZGLOSZENIA_META[wpis.status]} />
                                    <span className="text-slate-500">
                    {formatDateTimePl(wpis.dataZmiany)}
                  </span>
                                </div>

                                {wpis.komentarzPubliczny ? (
                                    <p className="rounded-md bg-slate-50 p-2 text-slate-800">
                                        {wpis.komentarzPubliczny}
                                    </p>
                                ) : (
                                    <p className="italic text-slate-400">
                                        Brak dodatkowego komunikatu dla tego etapu.
                                    </p>
                                )}
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </Modal>
    );
}