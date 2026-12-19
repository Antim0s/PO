import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { RolaPracownika } from '../domain/enums';
import { useSession } from './SessionContext';

export interface RequireRoleProps {
    role: RolaPracownika;
    children: ReactNode;
}

export function RequireRole({ role, children }: RequireRoleProps) {
    const { pracownik } = useSession();

    if (!pracownik || pracownik.funkcja !== role) {
        return <Navigate to="/" replace />;
    }

    return <>{children}</>;
}