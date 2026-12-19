import { useQuery } from '@tanstack/react-query';
import { residentApi } from '../../api/residentApi';
import { getResident } from '../../session/residentSession';

/**
 * Diagram „Zgłaszanie usterki”: Sprawdź status konta mieszkańca (REQ001 AC-06).
 *
 * Status jest zawsze pobierany z serwera. Konto może zostać zablokowane w trakcie
 * sesji (automatyczna blokada po 3 odrzuceniach za spam, RB-03), więc nie wolno
 * polegać na kopii zapisanej przy wyborze konta.
 */
export function useKontoMieszkanca() {
  const email = getResident()?.email;
  const query = useQuery({
    queryKey: ['konto-mieszkanca', email],
    queryFn: () => residentApi.mojeKonto(email),
    enabled: Boolean(email),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
  return { email, konto: query.data, isLoading: query.isLoading, error: query.error };
}
