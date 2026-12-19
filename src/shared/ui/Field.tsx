import type { ReactNode } from 'react';

export interface FieldProps {
    id: string;
    label: string;
    required?: boolean;
    hint?: string;
    error?: string;
    children: ReactNode;
}

export function Field({
                          id,
                          label,
                          required = false,
                          hint,
                          error,
                          children,
                      }: FieldProps) {
    return (
        <div className="space-y-1.5">
            <label
                htmlFor={id}
                className="block text-sm font-medium text-slate-800"
            >
                {label}
                {required && (
                    <span aria-hidden="true" className="ml-1 text-rose-600">
            *
          </span>
                )}
            </label>

            {children}

            {hint && !error && (
                <p id={`${id}-hint`} className="text-xs text-slate-500">
                    {hint}
                </p>
            )}

            {error && (
                <p id={`${id}-error`} role="alert" className="text-xs font-medium text-rose-600">
                    {error}
                </p>
            )}
        </div>
    );
}