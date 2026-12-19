import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ThumbsUp } from 'lucide-react';
import { residentApi } from '../../api/residentApi';
import { STATUS_ZGLOSZENIA_META } from '../../i18n/labels';

// REQ001 AC-09 (RB-05): podpowiedź duplikatów z możliwością poparcia.
// Wyświetlana po kliknięciu „Sprawdź podobne zgłoszenia”. Poparcie istniejącego
// zgłoszenia kończy przypadek użycia bez tworzenia nowego (diagram aktywności).
export function SimilarReports({ email, category, location, onSupported }) {
  const queryClient = useQueryClient();

  const { data: similar = [], isLoading, error } = useQuery({
    queryKey: ['podobne', email, category, location.lat, location.lng],
    queryFn: () =>
      residentApi.listPodobne(email, category, location.lat, location.lng),
  });

  const support = useMutation({
    mutationFn: (numer) => residentApi.poprzyj(email, numer),
    onSuccess: (_data, numer) => onSupported?.(numer),
    onSettled: () => queryClient.invalidateQueries(),
  });

  if (isLoading) {
    return <p className="text-xs text-slate-500">Wyszukiwanie podobnych zgłoszeń…</p>;
  }
  if (error) {
    return (
      <p role="alert" className="text-xs text-red-600">
        {error.message}
      </p>
    );
  }
  if (similar.length === 0) {
    return (
      <p className="text-xs text-slate-600">
        Brak podobnych aktywnych zgłoszeń w promieniu 150 m. Możesz kontynuować zgłaszanie.
      </p>
    );
  }

  return (
    <section
      aria-label="Podobne zgłoszenia w pobliżu"
      className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3"
    >
      <div>
        <h2 className="text-sm font-bold text-slate-900">
          Podobne zgłoszenia w pobliżu ({similar.length})
        </h2>
        <p className="text-xs text-slate-600">
          Jeśli to ta sama usterka, poprzyj istniejące zgłoszenie. Możesz też
          kontynuować dodawanie nowego.
        </p>
      </div>

      {support.error && (
        <p role="alert" className="text-xs text-red-600">
          {support.error.message}
        </p>
      )}

      <ul className="space-y-2">
        {similar.map((item) => (
          <li
            key={item.numerReferencyjny}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg p-3"
          >
            <div className="text-xs text-slate-600">
              <p className="text-sm font-semibold text-slate-900">{item.tytul}</p>
              <p>
                {item.numerReferencyjny} · ok. {item.odlegloscMetry} m ·{' '}
                {STATUS_ZGLOSZENIA_META[item.aktualnyStatus].label}
              </p>
              {item.adresTekstowy && <p>{item.adresTekstowy}</p>}
            </div>

            {item.mozliwePoparcie || item.czyPoparte ? (
              <button
                type="button"
                onClick={() => support.mutate(item.numerReferencyjny)}
                disabled={item.czyPoparte || support.isPending}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-emerald-50 cursor-pointer disabled:cursor-default disabled:bg-emerald-600 disabled:text-white"
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                {item.czyPoparte ? 'Poparto' : 'Potwierdzam problem'}
              </button>
            ) : (
              <span className="shrink-0 text-xs text-slate-500">
                {item.czyMoje ? 'Twoje zgłoszenie' : 'Czeka na weryfikację'}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
