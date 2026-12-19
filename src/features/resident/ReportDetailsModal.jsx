import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ThumbsUp } from 'lucide-react';
import { residentApi } from '../../api/residentApi';
import { STATUS_ZGLOSZENIA_META } from '../../i18n/labels';
import { EnumBadge } from '../../shared/ui/Badge';
import { Button } from '../../shared/ui/Button';
import { Modal } from '../../shared/ui/Modal';
import { formatDateTimePl } from '../../shared/utils/dateFormat';

// Diagram aktywności „Przeglądanie publicznych zgłoszeń”: szczegóły zgłoszenia
// (zdjęcia, historia bez notatek wewnętrznych, poparcia) i przycisk „Potwierdzam problem”.
export function ReportDetailsModal({ konto, numer, onClose }) {
  const queryClient = useQueryClient();
  const { data: report, error } = useQuery({
    queryKey: ['publiczne', konto.email, 'szczegoly', numer],
    queryFn: () => residentApi.szczegoly(konto.email, numer),
  });

  const support = useMutation({
    mutationFn: () => residentApi.poprzyj(konto.email, numer),
    onSettled: () => queryClient.invalidateQueries(),
  });

  // REQ007 AC-03 (RB-07): konto AKTYWNE, nie autor, jeszcze nie poparto.
  // Ostateczną weryfikację (także statusu publicznego) wykonuje serwer.
  const powodBlokady = !report
    ? null
    : konto.statusKonta !== 'AKTYWNE'
      ? 'Popierać zgłoszenia mogą tylko aktywne konta. Nadal możesz przeglądać zgłoszenia.'
      : null;
  const canSupport =
    report && !powodBlokady && !report.czyMoje && !report.czyPoparte && !support.isPending;

  return (
    <Modal
      open
      onClose={onClose}
      title={`Zgłoszenie ${numer}`}
      maxWidthClass="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Zamknij
          </Button>
          {report && (
            <Button onClick={() => support.mutate()} disabled={!canSupport}>
              <ThumbsUp className="w-4 h-4 mr-1.5 inline" />
              {report.czyPoparte
                ? 'Poparto'
                : report.czyMoje
                  ? 'Twoje zgłoszenie'
                  : 'Potwierdzam problem'}
            </Button>
          )}
        </>
      }
    >
      {(error || support.error) && (
        <p role="alert" className="mb-3 text-sm text-red-700">
          {(error || support.error).message}
        </p>
      )}
      {powodBlokady && !report?.czyPoparte && (
        <p className="mb-3 text-sm text-slate-600">{powodBlokady}</p>
      )}
      {!report ? (
        <p className="text-sm text-slate-500">Wczytywanie…</p>
      ) : (
        <div className="space-y-4 text-sm">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-blue-700">{report.kategoria.nazwa}</p>
            <h3 className="text-base font-bold text-slate-900">{report.tytul}</h3>
            <p className="text-slate-700">{report.opis}</p>
            {report.lokalizacja.adresTekstowy && (
              <p className="text-xs text-slate-500">{report.lokalizacja.adresTekstowy}</p>
            )}
            {report.jednostkaNazwa && (
              <p className="text-xs text-slate-600">
                Jednostka realizująca: <strong>{report.jednostkaNazwa}</strong>
              </p>
            )}
            <p className="text-xs text-slate-600">
              Poparcia: <strong>{report.liczbaPoparc}</strong> · Waga wiarygodności:{' '}
              <strong>{report.wagaWiarygodnosci}</strong>
            </p>
          </div>

          {report.zdjecia.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {report.zdjecia.map((src, i) => (
                <img
                  key={src.slice(-40) + i}
                  src={src}
                  alt={`${report.tytul} – zdjęcie ${i + 1}`}
                  className="h-24 w-full rounded-lg border border-slate-200 object-cover"
                />
              ))}
            </div>
          )}

          <section aria-label="Historia zgłoszenia" className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Historia zgłoszenia
            </h4>
            <ol className="space-y-2 border-l-2 border-slate-200 pl-4">
              {[...report.historiaZmian].reverse().map((wpis, i) => (
                <li key={wpis.dataZmiany + i} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <EnumBadge meta={STATUS_ZGLOSZENIA_META[wpis.status]} />
                    <span className="text-xs text-slate-500">
                      {formatDateTimePl(wpis.dataZmiany)}
                    </span>
                  </div>
                  {wpis.komentarzPubliczny && (
                    <p className="rounded-md bg-slate-50 p-2 text-xs text-slate-800">
                      {wpis.komentarzPubliczny}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </Modal>
  );
}
