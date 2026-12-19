import type { ReportActionDescriptor } from '../../../domain/rules/reportActions';
import { Button } from '../../../shared/ui/Button';

export interface ReportActionsProps {
    actions: readonly ReportActionDescriptor[];
    onTrigger: (action: ReportActionDescriptor) => void;
}

export function ReportActions({ actions, onTrigger }: ReportActionsProps) {
    if (actions.length === 0) {
        return null;
    }

    return (
        <section
            aria-label="Dostępne akcje"
            className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4"
        >
            {actions.map((action) => (
                <Button
                    key={action.id}
                    size="sm"
                    variant={action.variant}
                    disabled={action.disabled}
                    onClick={() => onTrigger(action)}
                >
                    {action.label}
                </Button>
            ))}
        </section>
    );
}