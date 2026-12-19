import type { SelectHTMLAttributes } from 'react';

export interface SelectOption {
    value: string;
    label: string;
    disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
    options: readonly SelectOption[];
    placeholder?: string;
    hasError?: boolean;
}

export function Select({
                           options,
                           placeholder,
                           hasError = false,
                           className = '',
                           ...rest
                       }: SelectProps) {
    const borderClasses = hasError
        ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/20'
        : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20';

    return (
        <select
            aria-invalid={hasError || undefined}
            className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-xs transition-colors focus:outline-none focus:ring-2 disabled:bg-slate-100 disabled:text-slate-500 ${borderClasses} ${className}`}
            {...rest}
        >
            {placeholder !== undefined && (
                <option value="">{placeholder}</option>
            )}
            {options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                    {opt.label}
                </option>
            ))}
        </select>
    );
}