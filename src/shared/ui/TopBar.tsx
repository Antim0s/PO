import { useNavigate } from 'react-router-dom';
import { useResetDemo } from '../../api/hooks';
import { ROLA_PRACOWNIKA_META } from '../../i18n/labels';
import { useSession } from '../../session/SessionContext';
import { Badge } from './Badge';
import { Button } from './Button';
import { useToast } from './Toast';

export function TopBar() {
    const navigate = useNavigate();
    const { pracownik, logout } = useSession();
    const resetDemo = useResetDemo();
    const { showToast } = useToast();

    if (!pracownik) {
        return null;
    }

    const handleChangeRole = () => {
        logout();
        navigate('/');
    };

    const handleResetDemo = () => {
        resetDemo.mutate(undefined, {
            onSuccess: () => {
                showToast({
                    message: 'Przywrócono początkowe dane demonstracyjne.',
                    variant: 'info',
                });
            },
            onError: () => {
                showToast({
                    message: 'Nie udało się zresetować danych demo.',
                    variant: 'error',
                });
            },
        });
    };

    return (
        <header className="border-b border-slate-200 bg-white px-4 py-3 shadow-2xs sm:px-6">
            <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-sm font-bold tracking-tight text-slate-900">
            System zgłaszania usterek
          </span>
                    <span className="text-slate-300">|</span>
                    <Badge tone={ROLA_PRACOWNIKA_META[pracownik.funkcja].tone}>
                        {ROLA_PRACOWNIKA_META[pracownik.funkcja].label}
                    </Badge>
                    <span className="text-sm font-medium text-slate-700">
            {pracownik.wyswietlanaNazwa}
          </span>
                    {pracownik.jednostkaMacierzystaSkrot && (
                        <Badge tone="slate">
                            Jednostka: {pracownik.jednostkaMacierzystaSkrot}
                        </Badge>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleResetDemo}
                        disabled={resetDemo.isPending}
                    >
                        {resetDemo.isPending ? 'Resetowanie…' : 'Resetuj dane demo'}
                    </Button>
                    <Button variant="secondary" size="sm" onClick={handleChangeRole}>
                        Zmień rolę
                    </Button>
                </div>
            </div>
        </header>
    );
}