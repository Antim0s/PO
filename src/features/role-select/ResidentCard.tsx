import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { residentApi } from '../../api/residentApi';
import { setResident } from '../../session/residentSession';
import { Button } from '../../shared/ui/Button';
import { Field } from '../../shared/ui/Field';
import { Select } from '../../shared/ui/Select';

const DEFAULT_EMAIL = 'jan.kowalski@wroclaw.pl';

function opisKonta(poziom: string, status: string): string {
    if (status === 'ZABLOKOWANE') return 'zablokowane';
    if (status === 'OCZEKUJACE_NA_AKTYWACJE') return 'nieaktywne';
    return poziom === 'ZEWNETRZNY_IDP_ZWERYFIKOWANY' ? 'zweryfikowane' : 'podstawowe';
}

export function ResidentCard() {
    const navigate = useNavigate();
    const { data: konta = [] } = useQuery({
        queryKey: ['mieszkancy'],
        queryFn: residentApi.listKonta,
    });
    const [email, setEmail] = useState(DEFAULT_EMAIL);
    const wybrane = konta.find((k) => k.email === email) ?? konta[0];

    const handleEnter = () => {
        if (!wybrane) return;
        setResident(wybrane);
        navigate('/mieszkaniec');
    };

    return (
        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="space-y-4">
                <div className="space-y-3">
                    <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                        Portal publiczny
                    </span>
                    <h2 className="text-xl font-semibold text-slate-900">Mieszkaniec</h2>
                    <p className="text-sm leading-relaxed text-slate-600">
                        Przeglądanie publicznej mapy zweryfikowanych zgłoszeń, zgłaszanie
                        nowych usterek w przestrzeni miejskiej oraz oddawanie głosów
                        poparcia.
                    </p>
                </div>
                <Field id="resident-select" label="Konto mieszkańca">
                    <Select
                        id="resident-select"
                        options={konta.map((k) => ({
                            value: k.email,
                            label: `${k.email} (${opisKonta(k.poziomWeryfikacji, k.statusKonta)})`,
                        }))}
                        value={wybrane?.email ?? ''}
                        onChange={(event) => setEmail(event.target.value)}
                    />
                </Field>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100">
                <Button className="w-full" onClick={handleEnter} disabled={!wybrane}>
                    Wejdź jako Mieszkaniec
                </Button>
            </div>
        </section>
    );
}
