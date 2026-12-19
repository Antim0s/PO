import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePracownicy } from '../../api/hooks';
import { useSession } from '../../session/SessionContext';
import { Button } from '../../shared/ui/Button';
import { Field } from '../../shared/ui/Field';
import { Select } from '../../shared/ui/Select';
import { Spinner } from '../../shared/ui/Spinner';
import { ResidentCard } from './ResidentCard';

export function RoleSelectPage() {
    const navigate = useNavigate();
    const { loginAs } = useSession();
    const { data: pracownicy, isLoading, isError, refetch } = usePracownicy();
    const [selectedServiceEmail, setSelectedServiceEmail] = useState<string>('');

    const dyspozytor = useMemo(
        () => pracownicy?.find((p) => p.funkcja === 'DYSPOZYTOR'),
        [pracownicy],
    );

    const przedstawiciele = useMemo(
        () =>
            (pracownicy ?? []).filter(
                (p) =>
                    p.funkcja === 'PRZEDSTAWICIEL_SLUZB' &&
                    Boolean(p.jednostkaMacierzystaSkrot),
            ),
        [pracownicy],
    );

    useEffect(() => {
        if (!selectedServiceEmail && przedstawiciele[0]) {
            setSelectedServiceEmail(przedstawiciele[0].email);
        }
    }, [przedstawiciele, selectedServiceEmail]);

    const serviceOptions = useMemo(
        () =>
            przedstawiciele.map((p) => ({
                value: p.email,
                label: `${p.jednostkaMacierzystaSkrot ?? '—'} – ${p.wyswietlanaNazwa}`,
            })),
        [przedstawiciele],
    );

    const handleEnterDispatcher = () => {
        if (!dyspozytor) return;
        loginAs(dyspozytor);
        navigate('/dyspozytor');
    };

    const handleEnterService = () => {
        const wybrany = przedstawiciele.find(
            (p) => p.email === selectedServiceEmail,
        );
        if (!wybrany) return;
        loginAs(wybrany);
        navigate('/sluzby');
    };

    return (
        <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
            <div className="w-full max-w-4xl space-y-6">
                <header className="text-center space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                        Panel operacyjny miasta
                    </p>
                    <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                        System zgłaszania usterek (tryb demo)
                    </h1>
                    <p className="text-sm text-slate-600">
                        Wybierz rolę w systemie, aby rozpocząć pracę z aplikacją MiejskieOko.
                    </p>
                </header>

                {isLoading && (
                    <div className="flex justify-center py-12">
                        <Spinner label="Wczytywanie kont operacyjnych…" />
                    </div>
                )}

                {isError && (
                    <div
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3"
                    >
                        <p className="text-sm font-medium text-rose-900">
                            Nie udało się pobrać listy pracowników z serwera.
                        </p>
                        <Button variant="secondary" size="sm" onClick={() => void refetch()}>
                            Spróbuj ponownie
                        </Button>
                    </div>
                )}

                {!isLoading && !isError && (
                    <div className="grid gap-6 md:grid-cols-2">
                        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                            <div className="space-y-3">
                <span className="inline-block rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                  Centrum koordynacji
                </span>
                                <h2 className="text-xl font-semibold text-slate-900">
                                    Dyspozytor
                                </h2>
                                <p className="text-sm leading-relaxed text-slate-600">
                                    Weryfikacja zgłoszeń z kolejki, delegowanie do jednostek
                                    odpowiedzialnych, oznaczanie duplikatów oraz korelacja z
                                    komunikatami zewnętrznymi operatorów mediów.
                                </p>
                                {dyspozytor && (
                                    <p className="text-xs text-slate-500">
                                        Konto demonstracyjne: <strong>{dyspozytor.wyswietlanaNazwa}</strong>
                                    </p>
                                )}
                            </div>

                            <div className="mt-6 pt-4 border-t border-slate-100">
                                <Button
                                    className="w-full"
                                    onClick={handleEnterDispatcher}
                                    disabled={!dyspozytor}
                                >
                                    Wejdź jako Dyspozytor
                                </Button>
                            </div>
                        </section>

                        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                            <div className="space-y-4">
                                <div className="space-y-3">
                  <span className="inline-block rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    Realizacja w terenie
                  </span>
                                    <h2 className="text-xl font-semibold text-slate-900">
                                        Przedstawiciel służb
                                    </h2>
                                    <p className="text-sm leading-relaxed text-slate-600">
                                        Obsługa zgłoszeń przypisanych wyłącznie do wybranej jednostki
                                        odpowiedzialnej oraz raportowanie postępu i zakończenia
                                        naprawy.
                                    </p>
                                </div>

                                <Field id="service-worker-select" label="Pracownik i jednostka">
                                    <Select
                                        id="service-worker-select"
                                        options={serviceOptions}
                                        value={selectedServiceEmail}
                                        onChange={(event) =>
                                            setSelectedServiceEmail(event.target.value)
                                        }
                                    />
                                </Field>
                            </div>

                            <div className="mt-6 pt-4 border-t border-slate-100">
                                <Button
                                    className="w-full"
                                    onClick={handleEnterService}
                                    disabled={!selectedServiceEmail}
                                >
                                    Wejdź jako Przedstawiciel służb
                                </Button>
                            </div>
                        </section>

                        <ResidentCard />
                    </div>
                )}
            </div>
        </main>
    );
}