import { ApiError, type ApiErrorCode, type FieldErrors } from '../ApiClient';

const BASE_URL = (
    (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api'
).replace(/\/+$/, '');

function errorCode(code: unknown, status: number): ApiErrorCode {
    if (code === 'VALIDATION' || code === 'FORBIDDEN' || code === 'NOT_FOUND') {
        return code;
    }
    if (status === 403) return 'FORBIDDEN';
    if (status === 404) return 'NOT_FOUND';
    return 'VALIDATION';
}

/**
 * Jedno miejsce komunikacji z backendem dla wszystkich ról.
 * Logowanie jest mockowe: wysyłamy tylko e-mail wybranego konta,
 * a backend sam ustala rolę i jednostkę na podstawie bazy.
 */
export async function apiRequest<T>(
    path: string,
    options: { email?: string; method?: string; body?: unknown } = {},
): Promise<T> {
    const headers: Record<string, string> = {};
    if (options.email) headers['X-Actor-Email'] = options.email;
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';

    const response = await fetch(`${BASE_URL}${path}`, {
        method: options.method ?? 'GET',
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });

    if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
            code?: unknown;
            message?: string;
            fieldErrors?: FieldErrors;
        } | null;
        throw new ApiError(
            errorCode(payload?.code, response.status),
            payload?.message || `Błąd komunikacji z serwerem (HTTP ${response.status}).`,
            payload?.fieldErrors ?? {},
        );
    }

    if (response.status === 204) {
        return undefined as T;
    }
    return (await response.json()) as T;
}
