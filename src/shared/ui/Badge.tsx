import type { ReactNode } from 'react';
import {
    BADGE_TONE_CLASSES,
    type BadgeTone,
    type EnumMeta,
} from '../../i18n/labels';

export interface BadgeProps {
    tone?: BadgeTone;
    children: ReactNode;
    className?: string;
}

export function Badge({ tone = 'slate', children, className = '' }: BadgeProps) {
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${BADGE_TONE_CLASSES[tone]} ${className}`}
        >
      {children}
    </span>
    );
}

export function EnumBadge({
                              meta,
                              className,
                          }: {
    meta: EnumMeta;
    className?: string;
}) {
    return (
        <Badge tone={meta.tone} className={className}>
            {meta.label}
        </Badge>
    );
}