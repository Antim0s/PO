import type { PriorytetZgloszenia, RolaPracownika, StatusZgloszenia } from '../enums';
import { getAktualnyStatus, isReadOnly } from '../selectors';
import type { JednostkaOdpowiedzialna, Zgloszenie } from '../types';

export interface Aktor {
    email: string;
    funkcja: RolaPracownika;
    jednostkaSkrot?: string;
}

export interface ZmianaStatusuInput {
    numer: string;
    nowyStatus: StatusZgloszenia;
    komentarzPubliczny?: string;
    notatkaWewnetrzna?: string;
    jednostkaSkrot?: string;
    zgloszenieGlowneNumer?: string;
    czySpam?: boolean;
    priorytet?: PriorytetZgloszenia;
}

/** RB-11: uzasadnienie przy ROZWIAZANE i ODRZUCONE. */
export const MIN_KOMENTARZ_ZAMKNIECIA = 15;
const BLAD_KOMENTARZA = `Uzasadnienie musi mieć co najmniej ${MIN_KOMENTARZ_ZAMKNIECIA} znaków`;

export type FieldErrors = Partial<Record<keyof ZmianaStatusuInput | 'form', string>>;

export interface ValidateZmianaStatusuContext {
    aktywneJednostki: readonly JednostkaOdpowiedzialna[];
    wszystkieZgloszenia: readonly Zgloszenie[];
}

export const SERVICE_TRANSITIONS: Partial<
    Record<StatusZgloszenia, readonly StatusZgloszenia[]>
> = {
    PRZYJETE_DO_REALIZACJI: ['W_TRAKCIE_NAPRAWY'],
    W_TRAKCIE_NAPRAWY: ['ROZWIAZANE'],
};

function czyAktywnaJednostka(
    skrot: string | undefined,
    jednostki: readonly JednostkaOdpowiedzialna[],
): boolean {
    if (!skrot) return false;
    return jednostki.some((j) => j.czyAktywna && j.skrotNazwy === skrot);
}

export function checkUprawnieniaZmiany(
    aktor: Aktor,
    zgloszenie: Pick<Zgloszenie, 'przypisanaJednostkaSkrot' | 'historiaZmian'>,
    nowyStatus: StatusZgloszenia,
): string | null {
    if (aktor.funkcja === 'DYSPOZYTOR') {
        return null;
    }

    if (aktor.funkcja === 'PRZEDSTAWICIEL_SLUZB') {
        if (
            !aktor.jednostkaSkrot ||
            zgloszenie.przypisanaJednostkaSkrot !== aktor.jednostkaSkrot
        ) {
            return 'Brak uprawnień do obsługi zgłoszeń przypisanych do innej jednostki.';
        }

        const obecnyStatus = getAktualnyStatus(zgloszenie);
        const dozwoloneCele = SERVICE_TRANSITIONS[obecnyStatus] ?? [];

        if (!dozwoloneCele.includes(nowyStatus)) {
            return 'Niedozwolone przejście statusu dla przedstawiciela służb.';
        }

        return null;
    }

    return 'Brak uprawnień do zmiany statusu zgłoszenia.';
}

export function validateZmianaStatusu(
    aktor: Aktor,
    zgloszenie: Zgloszenie,
    input: ZmianaStatusuInput,
    ctx: ValidateZmianaStatusuContext,
): FieldErrors {
    const errors: FieldErrors = {};

    if (isReadOnly(zgloszenie)) {
        errors.form = 'Zgłoszenie oznaczone jako duplikat jest tylko do odczytu.';
        return errors;
    }

    const bladUprawnien = checkUprawnieniaZmiany(aktor, zgloszenie, input.nowyStatus);
    if (bladUprawnien) {
        errors.form = bladUprawnien;
        return errors;
    }

    const obecnyStatus = getAktualnyStatus(zgloszenie);
    if (input.nowyStatus === obecnyStatus) {
        errors.nowyStatus = 'Nowy status musi różnić się od obecnego.';
        return errors;
    }

    if (input.czySpam && input.nowyStatus !== 'ODRZUCONE') {
        errors.czySpam = 'Jako spam można oznaczyć tylko odrzucenie.';
    }
    if (
        input.priorytet &&
        input.priorytet !== zgloszenie.priorytet &&
        aktor.funkcja !== 'DYSPOZYTOR'
    ) {
        errors.priorytet = 'Priorytet może zmienić tylko dyspozytor.';
    }

    const podanaJednostka = input.jednostkaSkrot?.trim();
    const docelowaJednostka = podanaJednostka || zgloszenie.przypisanaJednostkaSkrot;
    const komentarz = input.komentarzPubliczny?.trim() ?? '';

    switch (input.nowyStatus) {
        case 'NOWE':
        case 'ZWERYFIKOWANE':
            break;

        case 'PRZYJETE_DO_REALIZACJI': {
            if (!czyAktywnaJednostka(podanaJednostka, ctx.aktywneJednostki)) {
                errors.jednostkaSkrot = 'Wskaż jednostkę odpowiedzialną';
            }
            break;
        }

        case 'W_TRAKCIE_NAPRAWY': {
            if (!czyAktywnaJednostka(docelowaJednostka, ctx.aktywneJednostki)) {
                errors.jednostkaSkrot = 'Wskaż jednostkę odpowiedzialną';
            }
            break;
        }

        case 'ROZWIAZANE': {
            if (!czyAktywnaJednostka(docelowaJednostka, ctx.aktywneJednostki)) {
                errors.jednostkaSkrot = 'Wskaż jednostkę odpowiedzialną';
            }
            if (komentarz.length < MIN_KOMENTARZ_ZAMKNIECIA) {
                errors.komentarzPubliczny = BLAD_KOMENTARZA;
            }
            break;
        }

        case 'ODRZUCONE': {
            if (komentarz.length < MIN_KOMENTARZ_ZAMKNIECIA) {
                errors.komentarzPubliczny = BLAD_KOMENTARZA;
            }
            break;
        }

        case 'DUPLIKAT': {
            const glownyNumer = input.zgloszenieGlowneNumer?.trim();
            const glowne = glownyNumer
                ? ctx.wszystkieZgloszenia.find((z) => z.numerReferencyjny === glownyNumer)
                : undefined;

            // RB-06: płaska struktura duplikatów
            const maDuplikaty = ctx.wszystkieZgloszenia.some(
                (z) =>
                    z.zgloszenieGlowneNumer === zgloszenie.numerReferencyjny &&
                    getAktualnyStatus(z) === 'DUPLIKAT',
            );
            if (maDuplikaty) {
                errors.zgloszenieGlowneNumer =
                    'To zgłoszenie ma już przypięte duplikaty, więc samo nie może być duplikatem';
            } else if (
                !glownyNumer ||
                glownyNumer === zgloszenie.numerReferencyjny ||
                !glowne ||
                getAktualnyStatus(glowne) === 'DUPLIKAT'
            ) {
                errors.zgloszenieGlowneNumer = 'Wskaż istniejące zgłoszenie główne';
            }
            break;
        }
    }

    return errors;
}