import type { KontoMieszkanca } from '../api/residentApi';

// Logowanie mockowe: zapamiętujemy konto wybrane na ekranie startowym.
const STORAGE_KEY = 'szu.activeResident.v1';

export function getResident(): KontoMieszkanca | null {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        return raw ? (JSON.parse(raw) as KontoMieszkanca) : null;
    } catch {
        return null;
    }
}

export function setResident(konto: KontoMieszkanca): void {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(konto));
}
