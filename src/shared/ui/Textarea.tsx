import type { TextareaHTMLAttributes } from 'react';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    hasError?: boolean;
}

export function Textarea({
                             hasError = false,
                             rows = 3,
                             className = '',
                             ...rest
                         }: TextareaProps) {
    const borderClasses = hasError
        ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/20'
        : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/20';

    return (
        <textarea
            rows={rows}
            aria-invalid={hasError || undefined}
            className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-xs transition-colors focus:outline-none focus:ring-2 disabled:bg-slate-100 disabled:text-slate-500 ${borderClasses} ${className}`}
            {...rest}
        />
    );
}