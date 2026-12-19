import {
    createContext,
    useCallback,
    useContext,
    useState,
    type ReactNode,
} from 'react';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastItem {
    id: number;
    message: string;
    description?: string;
    variant: ToastVariant;
}

interface ToastContextValue {
    showToast: (params: {
        message: string;
        description?: string;
        variant?: ToastVariant;
    }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_STYLES: Record<ToastVariant, string> = {
    success: 'border-emerald-300 bg-emerald-50 text-emerald-950',
    error: 'border-rose-300 bg-rose-50 text-rose-950',
    info: 'border-blue-300 bg-blue-50 text-blue-950',
};

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    const dismiss = useCallback((id: number) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const showToast = useCallback(
        ({
             message,
             description,
             variant = 'success',
         }: {
            message: string;
            description?: string;
            variant?: ToastVariant;
        }) => {
            const id = Date.now() + Math.floor(Math.random() * 10_000);
            setToasts((prev) => [...prev, { id, message, description, variant }]);
            setTimeout(() => dismiss(id), 5000);
        },
        [dismiss],
    );

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            <div
                aria-live="polite"
                className="pointer-events-none fixed bottom-4 right-4 z-[1100] flex max-w-sm flex-col gap-2"
            >
                {toasts.map((toast) => (
                    <div
                        key={toast.id}
                        role="status"
                        className={`pointer-events-auto flex items-start justify-between gap-3 rounded-lg border p-3.5 shadow-lg ${VARIANT_STYLES[toast.variant]}`}
                    >
                        <div className="space-y-0.5 text-sm">
                            <p className="font-semibold">{toast.message}</p>
                            {toast.description && (
                                <p className="text-xs opacity-90">{toast.description}</p>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => dismiss(toast.id)}
                            aria-label="Zamknij powiadomienie"
                            className="text-xs opacity-70 hover:opacity-100"
                        >
                            ✕
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error('useToast musi być używany wewnątrz ToastProvider.');
    }
    return ctx;
}