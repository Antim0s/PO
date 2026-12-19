import L from 'leaflet';
import type { PriorytetZgloszenia, RodzajMediow } from '../../domain/enums';

export const PRIORITY_PIN_COLORS: Record<PriorytetZgloszenia, string> = {
    NISKI: '#64748b',
    STANDARDOWY: '#2563eb',
    WYSOKI: '#d97706',
    KRYTYCZNY: '#dc2626',
};

export const MEDIA_ICON_CONFIG: Record<
    RodzajMediow,
    { symbol: string; bg: string; border: string }
> = {
    ENERGIA_ELEKTRYCZNA: { symbol: '⚡', bg: '#fef3c7', border: '#d97706' },
    WODOCIAGI_I_KANALIZACJA: { symbol: '💧', bg: '#dbeafe', border: '#2563eb' },
    CIEPLOWNICTWO: { symbol: '🔥', bg: '#ffe4e6', border: '#e11d48' },
    OSWIETLENIE_ULICZNE: { symbol: '💡', bg: '#e0e7ff', border: '#4f46e5' },
    INFRASTRUKTURA_DROGOWA: { symbol: '🚧', bg: '#f1f5f9', border: '#475569' },
    INNE: { symbol: '📡', bg: '#f3e8ff', border: '#7c3aed' },
};

export function createReportDivIcon(
    priorytet: PriorytetZgloszenia,
    isSelected: boolean,
): L.DivIcon {
    const color = PRIORITY_PIN_COLORS[priorytet];
    const size = isSelected ? 26 : 18;
    const ring = isSelected
        ? 'box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.35), 0 2px 6px rgba(0,0,0,0.35);'
        : 'box-shadow: 0 1px 4px rgba(0,0,0,0.35);';

    return L.divIcon({
        className: '',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;${ring}"></div>`,
    });
}

export function createExternalDivIcon(rodzajMediow: RodzajMediow): L.DivIcon {
    const cfg = MEDIA_ICON_CONFIG[rodzajMediow];
    return L.divIcon({
        className: '',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        html: `<div style="width:28px;height:28px;border-radius:6px;background:${cfg.bg};border:2px solid ${cfg.border};display:flex;align-items:center;justify-content:center;font-size:15px;box-shadow:0 2px 6px rgba(15,23,42,0.28);">${cfg.symbol}</div>`,
    });
}