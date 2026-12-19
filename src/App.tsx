import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import type { ApiClient } from './api/ApiClient';
import { ApiProvider } from './api/ApiProvider';
import { httpApi } from './api/http/httpApi';
import { DispatcherPage } from './features/dispatcher/DispatcherPage';
import ReportForm from './features/resident/ReportForm';
import ReportList from './features/resident/ReportList';
import { RoleSelectPage } from './features/role-select/RoleSelectPage';
import { ServicePage } from './features/service/ServicePage';
import { RequireRole } from './session/RequireRole';
import { getResident } from './session/residentSession';
import { SessionProvider } from './session/SessionContext';
import { ToastProvider } from './shared/ui/Toast';

// Prosty układ dla widoku Mieszkańca (Mapa + Formularz + powrót do wyboru roli)
function ResidentLayout({ children }: { children: ReactNode }) {
    if (!getResident()) {
        return <Navigate to="/" replace />;
    }
    return (
        <div className="min-h-screen bg-slate-100 text-slate-800">
            <nav className="bg-slate-800 text-white p-4 shadow-md">
                <div className="max-w-6xl mx-auto flex items-center gap-6 font-semibold">
                    <Link to="/" className="text-slate-300 hover:text-white text-sm">
                        ← Zmień rolę
                    </Link>
                    <Link to="/mieszkaniec" className="hover:text-blue-300 transition">
                        Publiczna Mapa Zgłoszeń
                    </Link>
                    <Link to="/mieszkaniec/dodaj" className="hover:text-blue-300 transition">
                        Zgłoś Usterkę
                    </Link>
                    <span className="ml-auto text-xs font-normal text-slate-300">
                        {getResident()?.email}
                    </span>
                </div>
            </nav>
            <main className="max-w-6xl mx-auto p-4 mt-4">{children}</main>
        </div>
    );
}

export interface AppProps {
    apiClient?: ApiClient;
}

export function App({ apiClient = httpApi }: AppProps) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        retry: false,
                        staleTime: 10_000,
                    },
                },
            }),
    );

    return (
        <QueryClientProvider client={queryClient}>
            <ApiProvider client={apiClient}>
                <SessionProvider>
                    <ToastProvider>
                        <BrowserRouter>
                            <Routes>
                                <Route path="/" element={<RoleSelectPage />} />
                                <Route
                                    path="/mieszkaniec"
                                    element={
                                        <ResidentLayout>
                                            <ReportList />
                                        </ResidentLayout>
                                    }
                                />
                                <Route
                                    path="/mieszkaniec/dodaj"
                                    element={
                                        <ResidentLayout>
                                            <ReportForm />
                                        </ResidentLayout>
                                    }
                                />
                                <Route
                                    path="/dyspozytor"
                                    element={
                                        <RequireRole role="DYSPOZYTOR">
                                            <DispatcherPage />
                                        </RequireRole>
                                    }
                                />
                                <Route
                                    path="/sluzby"
                                    element={
                                        <RequireRole role="PRZEDSTAWICIEL_SLUZB">
                                            <ServicePage />
                                        </RequireRole>
                                    }
                                />
                                <Route path="*" element={<Navigate to="/" replace />} />
                            </Routes>
                        </BrowserRouter>
                    </ToastProvider>
                </SessionProvider>
            </ApiProvider>
        </QueryClientProvider>
    );
}