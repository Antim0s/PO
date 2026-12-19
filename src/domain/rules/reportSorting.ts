import { PRIORYTET_WAGA } from '../enums';
import type { ZgloszenieDto } from '../types';

export function sortReportsByPriority(
    zgloszenia: readonly ZgloszenieDto[],
): ZgloszenieDto[] {
    const kopia = [...zgloszenia];
    kopia.sort((a, b) => {
        const roznicaPriorytetu =
            PRIORYTET_WAGA[b.priorytet] - PRIORYTET_WAGA[a.priorytet];
        if (roznicaPriorytetu !== 0) {
            return roznicaPriorytetu;
        }
        if (b.wagaWiarygodnosci !== a.wagaWiarygodnosci) {
            return b.wagaWiarygodnosci - a.wagaWiarygodnosci;
        }
        return Date.parse(b.dataUtworzenia) - Date.parse(a.dataUtworzenia);
    });
    return kopia;
}

/** REQ004 AC-01: kolejka dyspozytora domyślnie według wagi wiarygodności. */
export function sortReportsByCredibility(
    zgloszenia: readonly ZgloszenieDto[],
): ZgloszenieDto[] {
    return [...zgloszenia].sort(
        (a, b) =>
            b.wagaWiarygodnosci - a.wagaWiarygodnosci ||
            Date.parse(b.dataUtworzenia) - Date.parse(a.dataUtworzenia),
    );
}
