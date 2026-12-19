import { useMemo } from 'react';
import { useZgloszenia } from '../../api/hooks';
import { useSession } from '../../session/SessionContext';
import { Field } from '../../shared/ui/Field';

export interface DuplicateTargetPickerProps {
    currentNumer: string;
    value: string;
    onChange: (value: string) => void;
    onBlur: () => void;
    error?: string;
}

export function DuplicateTargetPicker({
                                          currentNumer,
                                          value,
                                          onChange,
                                          onBlur,
                                          error,
                                      }: DuplicateTargetPickerProps) {
    const { aktor } = useSession();
    const { data: wszystkieZgloszenia = [] } = useZgloszenia(
        {},
        aktor ?? undefined,
    );

    const kandydaciDuplikatu = useMemo(() => {
        const fraza = value.trim().toLowerCase();
        return wszystkieZgloszenia
            .filter(
                (z) =>
                    z.numerReferencyjny !== currentNumer &&
                    z.aktualnyStatus !== 'DUPLIKAT',
            )
            .filter((z) => {
                if (!fraza) return true;
                return (
                    z.numerReferencyjny.toLowerCase().includes(fraza) ||
                    z.tytul.toLowerCase().includes(fraza)
                );
            })
            .slice(0, 6);
    }, [wszystkieZgloszenia, currentNumer, value]);

    return (
        <Field
            id="zgloszenie-glowne-input"
            label="Zgłoszenie główne"
            required
            hint="Wpisz numer referencyjny lub wybierz sprawę z listy poniżej."
            error={error}
        >
            <input
                id="zgloszenie-glowne-input"
                type="text"
                value={value}
                onBlur={onBlur}
                onChange={(event) => onChange(event.target.value)}
                placeholder="np. ZGL-2026-000001"
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            {kandydaciDuplikatu.length > 0 && (
                <ul className="mt-1.5 max-h-36 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 text-xs">
                    {kandydaciDuplikatu.map((kandydat) => (
                        <li key={kandydat.numerReferencyjny}>
                            <button
                                type="button"
                                onClick={() => onChange(kandydat.numerReferencyjny)}
                                className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left hover:bg-blue-50"
                            >
                <span className="font-mono font-semibold text-slate-800">
                  {kandydat.numerReferencyjny}
                </span>
                                <span className="truncate text-slate-600">
                  {kandydat.tytul}
                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </Field>
    );
}