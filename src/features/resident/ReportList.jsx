import { useMemo, useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import {
  ThumbsUp,
  CheckCircle,
  MapPin,
  PlusCircle,
  Filter,
  Building2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Radio,
} from 'lucide-react';
import { residentApi } from '../../api/residentApi';
import { accountBlockMessage } from './AccountNotice';
import { ReportDetailsModal } from './ReportDetailsModal';
import { useKontoMieszkanca } from './useKontoMieszkanca';

// Naprawa domyślnych ikon pinezek Leaflet w środowisku Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const WROCLAW_CENTER = [51.107883, 17.038538];

const STATUS_BADGES = {
  ZWERYFIKOWANE: {
    label: 'Zweryfikowane',
    classes: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  PRZYJETE_DO_REALIZACJI: {
    label: 'Przekazane do służb',
    classes: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  W_TRAKCIE_NAPRAWY: {
    label: 'W realizacji',
    classes: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  ROZWIAZANE: {
    label: 'Zakończone',
    classes: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
};

function FlyToLocation({ target }) {
  const map = useMap();

  useEffect(() => {
    if (target) {
      map.flyTo([target.lat, target.lng], 16, { duration: 0.8 });
    }
  }, [target, map]);

  return null;
}

// Pin obszarMapy: aktualnie widoczny fragment mapy przekazywany do systemu
function MapAreaWatcher({ onChange }) {
  const map = useMapEvents({
    moveend: () => onChange(toObszar(map.getBounds())),
  });

  useEffect(() => {
    onChange(toObszar(map.getBounds()));
  }, [map, onChange]);

  return null;
}

const round = (v) => Math.round(v * 1e5) / 1e5;

function toObszar(bounds) {
  return {
    minLat: round(bounds.getSouth()),
    maxLat: round(bounds.getNorth()),
    minLon: round(bounds.getWest()),
    maxLon: round(bounds.getEast()),
  };
}

function SupportInfo({ report }) {
  return (
    <span className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1">
      {report.czyPoparte ? (
        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
      ) : (
        <ThumbsUp className="w-3.5 h-3.5 text-slate-400" />
      )}
      Poparcia: {report.liczbaPoparc} · Waga: {report.wagaWiarygodnosci}
      {report.czyPoparte && <span className="text-emerald-700">· Poparto</span>}
    </span>
  );
}

export default function ReportList() {
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [showExternalZones, setShowExternalZones] = useState(true);
  const [focusedCoords, setFocusedCoords] = useState(null);
  const [detailsNumer, setDetailsNumer] = useState(null);
  const [obszarMapy, setObszarMapy] = useState(null);

  const { email, konto } = useKontoMieszkanca();
  const blockMessage = konto ? accountBlockMessage(konto) : null;

  // Diagram „Przeglądanie publicznych zgłoszeń”: system pobiera zgłoszenia o statusie
  // publicznym dla kategoriiFiltra i obszaruMapy; autorzy są zanonimizowani (REQ007 AC-01).
  const kategoriaKod = selectedCategory === 'ALL' ? undefined : selectedCategory;
  const reportsQuery = useQuery({
    queryKey: ['publiczne', email, kategoriaKod, obszarMapy],
    queryFn: () =>
      residentApi.listPubliczne(email, {
        kategoriaKod,
        obszarMapy: obszarMapy ?? undefined,
      }),
    enabled: Boolean(obszarMapy),
    placeholderData: (previous) => previous,
  });
  const publicReports = useMemo(() => reportsQuery.data ?? [], [reportsQuery.data]);

  const kategorieQuery = useQuery({
    queryKey: ['kategorie'],
    queryFn: residentApi.listKategorie,
  });

  // Aktywne strefy awarii i planowanych wyłączeń od dostawców mediów
  const komunikatyQuery = useQuery({
    queryKey: ['komunikaty'],
    queryFn: residentApi.listKomunikaty,
  });
  const activeKomunikaty = (komunikatyQuery.data ?? []).filter((k) => k.czyAktywny);

  // Filtr kategorii ze słownika kategorii (pin kategoriaFiltra)
  const availableCategories = useMemo(
    () => (kategorieQuery.data ?? []).map((k) => [k.kodKategorii, k.nazwa]),
    [kategorieQuery.data],
  );

  // Status jest dodatkowym filtrem prezentacji (działa na już pobranych zgłoszeniach)
  const filteredReports = useMemo(
    () =>
      publicReports.filter(
        (report) => selectedStatus === 'ALL' || report.aktualnyStatus === selectedStatus,
      ),
    [publicReports, selectedStatus],
  );

  return (
    <div className="space-y-6">
      {/* Nagłówek i przycisk nowego zgłoszenia */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Publiczna Mapa Zgłoszeń
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Przeglądaj zweryfikowane usterki w przestrzeni miejskiej i potwierdzaj ich ważność.
          </p>
        </div>

        {blockMessage ? (
          <div className="sm:max-w-sm space-y-2">
            <button
              type="button"
              disabled
              className="inline-flex items-center justify-center gap-2 bg-slate-300 text-white font-semibold px-4 py-2.5 rounded-lg"
            >
              <PlusCircle className="w-5 h-5" />
              Zgłoś nową usterkę
            </button>
            <p className="text-xs text-red-700">{blockMessage}</p>
          </div>
        ) : (
          <Link
            to="/mieszkaniec/dodaj"
            className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 rounded-lg transition shadow-xs"
          >
            <PlusCircle className="w-5 h-5" />
            Zgłoś nową usterkę
          </Link>
        )}
      </div>

      {reportsQuery.error && (
        <div role="alert" className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
          {reportsQuery.error.message}
        </div>
      )}

      {/* Pasek filtrów */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Filter className="w-4 h-4 text-slate-500" />
          Filtruj:
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="ALL">Wszystkie kategorie</option>
          {availableCategories.map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="ALL">Wszystkie statusy</option>
          <option value="ZWERYFIKOWANE">Zweryfikowane</option>
          <option value="PRZYJETE_DO_REALIZACJI">Przekazane do służb</option>
          <option value="W_TRAKCIE_NAPRAWY">W realizacji</option>
          <option value="ROZWIAZANE">Zakończone</option>
        </select>

        <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showExternalZones}
            onChange={(e) => setShowExternalZones(e.target.checked)}
            className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
          />
          <Radio className="w-4 h-4 text-sky-600" />
          <span>Strefy awarii mediów ({activeKomunikaty.length})</span>
        </label>

        <span className="text-xs text-slate-500 sm:ml-auto">
          Widoczne na mapie: <strong>{filteredReports.length}</strong>
        </span>
      </div>

      {/* Mapa OpenStreetMap (Leaflet) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="h-[460px] w-full relative z-0">
          <MapContainer
            center={WROCLAW_CENTER}
            zoom={13}
            className="h-full w-full"
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution="&copy; OpenStreetMap contributors"
            />
            <FlyToLocation target={focusedCoords} />
            <MapAreaWatcher onChange={setObszarMapy} />

            {/* Okręgi stref awarii i wyłączeń dostawców zewnętrznych (np. MPWiK) */}
            {showExternalZones &&
              activeKomunikaty.map((kom) => {
                const isWater = kom.rodzajMediow === 'WODOCIAGI_I_KANALIZACJA';
                return (
                  <Circle
                    key={kom.idZewnetrzneDostawcy}
                    center={[
                      kom.obszarObowiazywania.szerokoscGeograficzna,
                      kom.obszarObowiazywania.dlugoscGeograficzna,
                    ]}
                    radius={kom.promienMetrow}
                    pathOptions={{
                      color: isWater ? '#0284c7' : '#d97706',
                      fillColor: isWater ? '#0ea5e9' : '#f59e0b',
                      fillOpacity: 0.18,
                      weight: 2,
                      dashArray: '6 6',
                    }}
                  >
                    <Popup maxWidth={300} minWidth={240}>
                      <div className="space-y-1.5 py-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wide text-sky-700">
                            {kom.dostawca}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                            {kom.typKomunikatu === 'AWARIA_SIECIOWA'
                              ? 'Awaria sieci'
                              : 'Planowane wyłączenie'}
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm leading-snug">
                          {kom.tytul}
                        </h3>
                        <p className="text-xs text-slate-600">
                          {kom.trescKomunikatu}
                        </p>
                        {kom.planowanaDataZakonczenia && (
                          <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                            Planowane zakończenie:{' '}
                            <strong>
                              {new Date(
                                kom.planowanaDataZakonczenia,
                              ).toLocaleString('pl-PL', {
                                dateStyle: 'short',
                                timeStyle: 'short',
                              })}
                            </strong>
                          </p>
                        )}
                      </div>
                    </Popup>
                  </Circle>
                );
              })}

            {/* Pinezki zgłoszeń mieszkańców */}
            {filteredReports.map((report) => {
              const badge = STATUS_BADGES[report.aktualnyStatus] || {
                label: report.aktualnyStatus,
                classes: 'bg-slate-100 text-slate-800 border-slate-200',
              };
              const photoUrl = report.zdjecia[0];

              return (
                <Marker
                  key={report.numerReferencyjny}
                  position={[
                    report.lokalizacja.szerokoscGeograficzna,
                    report.lokalizacja.dlugoscGeograficzna,
                  ]}
                >
                  <Popup maxWidth={300} minWidth={250}>
                    <div className="space-y-2 py-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-semibold text-slate-500">
                          {report.numerReferencyjny}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <h3 className="font-bold text-slate-900 text-sm leading-snug">
                        {report.tytul}
                      </h3>

                      <p className="text-xs font-medium text-blue-700">
                        {report.kategoria.nazwa}
                      </p>

                      {photoUrl && (
                        <img
                          src={photoUrl}
                          alt={report.tytul}
                          className="w-full h-32 object-cover rounded-md border border-slate-200"
                        />
                      )}

                      <p className="text-xs text-slate-600 line-clamp-3">
                        {report.opis}
                      </p>
                      <button
                        type="button"
                        onClick={() => setDetailsNumer(report.numerReferencyjny)}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                      >
                        Szczegóły i historia
                      </button>

                      {report.lokalizacja.adresTekstowy && (
                        <p className="text-[11px] text-slate-500 flex items-start gap-1">
                          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{report.lokalizacja.adresTekstowy}</span>
                        </p>
                      )}

                      {/* Poparcie odbywa się w szczegółach zgłoszenia (diagram aktywności) */}
                      <div className="pt-2 border-t border-slate-200">
                        <SupportInfo report={report} />
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>
      </div>

      {/* Lista kart zgłoszeń pod mapą */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredReports.length === 0 ? (
          <div className="col-span-full bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500">
            Brak publicznych zgłoszeń w widocznym obszarze mapy dla wybranych filtrów.
          </div>
        ) : (
          filteredReports.map((report) => {
            const badge = STATUS_BADGES[report.aktualnyStatus] || {
              label: report.aktualnyStatus,
              classes: 'bg-slate-100 text-slate-800 border-slate-200',
            };
            const photoUrl = report.zdjecia[0];
            const latestComment = report.ostatniKomentarz;

            return (
              <article
                key={report.numerReferencyjny}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-slate-300 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-slate-500">
                      {report.numerReferencyjny}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badge.classes}`}
                    >
                      {report.aktualnyStatus === 'ROZWIAZANE' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : report.aktualnyStatus === 'W_TRAKCIE_NAPRAWY' ? (
                        <Clock className="w-3.5 h-3.5" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5" />
                      )}
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex gap-4">
                    {photoUrl && (
                      <img
                        src={photoUrl}
                        alt={report.tytul}
                        className="w-24 h-24 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    )}
                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-blue-700">
                        {report.kategoria.nazwa}
                      </span>
                      <h2 className="font-bold text-slate-900 text-base leading-snug">
                        {report.tytul}
                      </h2>
                      <p className="text-sm text-slate-600 line-clamp-2">
                        {report.opis}
                      </p>
                    </div>
                  </div>

                  {report.lokalizacja.adresTekstowy && (
                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{report.lokalizacja.adresTekstowy}</span>
                    </div>
                  )}

                  {report.zdjecia.length > 1 && (
                    <div className="flex gap-2">
                      {report.zdjecia.slice(1).map((src, i) => (
                        <img
                          key={src.slice(-40) + i}
                          src={src}
                          alt={`${report.tytul} – zdjęcie ${i + 2}`}
                          className="w-16 h-16 rounded-lg object-cover border border-slate-200"
                        />
                      ))}
                    </div>
                  )}

                  {report.lokalizacja.promienMetrow && (
                    <p className="text-xs text-slate-500">
                      Obszar usterki: ok. {report.lokalizacja.promienMetrow} m
                    </p>
                  )}

                  {report.jednostkaNazwa && (
                    <div className="text-xs text-slate-600 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        Jednostka realizująca:{' '}
                        <strong>{report.jednostkaNazwa}</strong>
                      </span>
                    </div>
                  )}

                  {latestComment && (
                    <div className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-700">
                      <span className="font-semibold">Komunikat statusu: </span>
                      {latestComment}
                    </div>
                  )}
                </div>

                {/* Dolny pasek: Przybliżenie na mapie + Głosowanie */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFocusedCoords({
                        lat: report.lokalizacja.szerokoscGeograficzna,
                        lng: report.lokalizacja.dlugoscGeograficzna,
                      });
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Pokaż na mapie
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailsNumer(report.numerReferencyjny)}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                  >
                    Szczegóły
                  </button>

                  <SupportInfo report={report} />
                </div>
              </article>
            );
          })
        )}
      </div>
      {detailsNumer && konto && (
        <ReportDetailsModal
          konto={konto}
          numer={detailsNumer}
          onClose={() => setDetailsNumer(null)}
        />
      )}
    </div>
  );
}