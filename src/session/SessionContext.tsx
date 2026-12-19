import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import type { Aktor } from '../domain/rules/statusRules';
import type { PracownikObslugi } from '../domain/types';

const STORAGE_KEY = 'szu.activeWorker.v1';

function readInitialSession(): PracownikObslugi | null {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<PracownikObslugi>;
        if (
            typeof parsed.email === 'string' &&
            typeof parsed.wyswietlanaNazwa === 'string' &&
            typeof parsed.funkcja === 'string'
        ) {
            return {
                email: parsed.email,
                wyswietlanaNazwa: parsed.wyswietlanaNazwa,
                funkcja: parsed.funkcja,
                ...(typeof parsed.jednostkaMacierzystaSkrot === 'string'
                    ? { jednostkaMacierzystaSkrot: parsed.jednostkaMacierzystaSkrot }
                    : {}),
            };
        }
        return null;
    } catch {
        return null;
    }
}

export interface SessionContextValue {
    pracownik: PracownikObslugi | null;
    aktor: Aktor | null;
    loginAs: (pracownik: PracownikObslugi) => void;
    logout: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
    const [pracownik, setPracownik] = useState<PracownikObslugi | null>(
        readInitialSession,
    );

    const loginAs = useCallback((wybrany: PracownikObslugi) => {
        setPracownik(wybrany);
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(wybrany));
        } catch {
            // Ignorujemy brak dostępu do sessionStorage w restrykcyjnym trybie przeglądarki
        }
    }, []);

    const logout = useCallback(() => {
        setPracownik(null);
        try {
            sessionStorage.removeItem(STORAGE_KEY);
        } catch {
            // Ignorujemy brak dostępu do sessionStorage
        }
    }, []);

    const aktor = useMemo<Aktor | null>(() => {
        if (!pracownik) return null;
        return {
            email: pracownik.email,
            funkcja: pracownik.funkcja,
            ...(pracownik.jednostkaMacierzystaSkrot
                ? { jednostkaSkrot: pracownik.jednostkaMacierzystaSkrot }
                : {}),
        };
    }, [pracownik]);

    const value = useMemo(
        () => ({ pracownik, aktor, loginAs, logout }),
        [pracownik, aktor, loginAs, logout],
    );

    return (
        <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession(): SessionContextValue {
    const ctx = useContext(SessionContext);
    if (!ctx) {
        throw new Error('useSession musi być używany wewnątrz SessionProvider.');
    }
    return ctx;
}