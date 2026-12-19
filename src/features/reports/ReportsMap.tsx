import { useEffect, useMemo, useState } from 'react';
import {
    Circle,
    MapContainer,
    Marker,
    Popup,
    TileLayer,
    Tooltip,
    useMap,
} from 'react-leaflet';
import type { KomunikatZewnetrznyDto, ZgloszenieDto } from '../../domain/types';
import {
    RODZAJ_MEDIOW_META,
    STATUS_ZGLOSZENIA_META,
    TYP_KOMUNIKATU_META,
} from '../../i18n/labels';
import { formatDateTimePl } from '../../shared/utils/dateFormat';
import {
    createExternalDivIcon,
    createReportDivIcon,
    MEDIA_ICON_CONFIG,
} from './mapIcons';
import { ReportsMapLegend } from './ReportsMapLegend';

const WROCLAW_CENTER: [number, number] = [51.1079, 17.0385];

function MapResizeHandler({ triggerKey }: { triggerKey: string }) {
    const map = useMap();

    useEffect(() => {
        const timer = window.setTimeout(() => {
            map.invalidateSize();
        }, 50);
        return () => window.clearTimeout(timer);
    }, [map, triggerKey]);

    return null;
}

export interface ReportsMapExternalLayer {
    komunikaty: readonly KomunikatZewnetrznyDto[];
}

export interface ReportsMapProps {
    zgloszenia: readonly ZgloszenieDto[];
    externalLayer?: ReportsMapExternalLayer;
    selectedNumer?: string;
    onSelect: (numer: string) => void;
}

export function ReportsMap({
                               zgloszenia,
                               externalLayer,
                               selectedNumer,
                               onSelect,
                           }: ReportsMapProps) {
    const [showReportsLayer, setShowReportsLayer] = useState(true);
    const [showExternalLayer, setShowExternalLayer] = useState(true);

    const aktywneKomunikaty = useMemo(
        () => (externalLayer?.komunikaty ?? []).filter((k) => k.czyAktywny),
        [externalLayer],
    );

    const center = useMemo<[number, number]>(() => {
        const selected = zgloszenia.find(
            (z) => z.numerReferencyjny === selectedNumer,
        );
        const target = selected ?? zgloszenia[0];
        if (!target) {
            return WROCLAW_CENTER;
        }
        return [
            target.lokalizacja.szerokoscGeograficzna,
            target.lokalizacja.dlugoscGeograficzna,
        ];
    }, [zgloszenia, selectedNumer]);

    return (
        <div className="space-y-3">
            <ReportsMapLegend
                reportsCount={zgloszenia.length}
                showReportsLayer={showReportsLayer}
                onToggleReportsLayer={setShowReportsLayer}
                externalLayer={
                    externalLayer
                        ? {
                            activeCount: aktywneKomunikaty.length,
                            visible: showExternalLayer,
                            onToggle: setShowExternalLayer,
                        }
                        : undefined
                }
            />

            <div className="h-[540px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-2xs">
                <MapContainer
                    center={center}
                    zoom={14}
                    className="h-full w-full"
                    scrollWheelZoom
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <MapResizeHandler triggerKey={selectedNumer ?? 'none'} />

                    {externalLayer &&
                        showExternalLayer &&
                        aktywneKomunikaty.map((k) => {
                            const pos: [number, number] = [
                                k.obszarObowiazywania.szerokoscGeograficzna,
                                k.obszarObowiazywania.dlugoscGeograficzna,
                            ];
                            const strokeColor = MEDIA_ICON_CONFIG[k.rodzajMediow].border;
                            return (
                                <div key={k.idZewnetrzneDostawcy}>
                                    <Circle
                                        center={pos}
                                        radius={k.promienMetrow}
                                        pathOptions={{
                                            color: strokeColor,
                                            fillColor: strokeColor,
                                            fillOpacity: 0.12,
                                            weight: 1.5,
                                            dashArray: '5 5',
                                        }}
                                    />
                                    <Marker
                                        position={pos}
                                        icon={createExternalDivIcon(k.rodzajMediow)}
                                    >
                                        <Popup>
                                            <div className="space-y-1 text-xs">
                                                <div className="font-bold text-slate-900">
                                                    {k.dostawca}
                                                </div>
                                                <div className="font-semibold text-blue-700">
                                                    {TYP_KOMUNIKATU_META[k.typKomunikatu].label} •{' '}
                                                    {RODZAJ_MEDIOW_META[k.rodzajMediow].label}
                                                </div>
                                                <div className="font-medium text-slate-800">
                                                    {k.tytul}
                                                </div>
                                                <p className="text-slate-600">{k.trescKomunikatu}</p>
                                                <div className="pt-1 text-[11px] text-slate-500">
                                                    Okres: {formatDateTimePl(k.dataRozpoczecia)} –{' '}
                                                    {k.planowanaDataZakonczenia
                                                        ? formatDateTimePl(k.planowanaDataZakonczenia)
                                                        : 'do odwołania'}{' '}
                                                    (zasięg {k.promienMetrow} m)
                                                </div>
                                            </div>
                                        </Popup>
                                    </Marker>
                                </div>
                            );
                        })}

                    {showReportsLayer &&
                        zgloszenia.map((z) => {
                            const isSelected = z.numerReferencyjny === selectedNumer;
                            return (
                                <Marker
                                    key={z.numerReferencyjny}
                                    position={[
                                        z.lokalizacja.szerokoscGeograficzna,
                                        z.lokalizacja.dlugoscGeograficzna,
                                    ]}
                                    icon={createReportDivIcon(z.priorytet, isSelected)}
                                    eventHandlers={{
                                        click: () => onSelect(z.numerReferencyjny),
                                    }}
                                >
                                    <Tooltip direction="top" offset={[0, -8]}>
                                        <div className="text-xs">
                                            <div className="font-mono font-semibold">
                                                {z.numerReferencyjny}
                                            </div>
                                            <div className="font-medium">{z.tytul}</div>
                                            <div className="text-slate-600">
                                                Status: {STATUS_ZGLOSZENIA_META[z.aktualnyStatus].label}
                                            </div>
                                        </div>
                                    </Tooltip>
                                </Marker>
                            );
                        })}
                </MapContainer>
            </div>
        </div>
    );
}