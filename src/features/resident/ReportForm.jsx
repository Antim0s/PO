import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  MapContainer,
  TileLayer,
  Marker,
  Circle,
  useMapEvents,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  Upload,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Search,
  Send,
  X,
} from 'lucide-react';
import { residentApi } from '../../api/residentApi';
import { accountBlockMessage } from './AccountNotice';
import { SimilarReports } from './SimilarReports';
import { useKontoMieszkanca } from './useKontoMieszkanca';

// Naprawa domyślnych ikon pinezek Leaflet w Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const WROCLAW_CENTER = [51.107883, 17.038538];

const MAX_PHOTOS = 3;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png'];

const FIELD_NAMES = {
  title: 'tytuł',
  category: 'kategoria',
  description: 'opis (min. 20 znaków)',
  address: 'adres',
  location: 'lokalizacja na mapie',
  radius: 'poprawny promień',
};

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const schema = z.object({
  // REQ001 AC-01: tytuł jest obowiązkowy (bez minimalnej długości)
  title: z
    .string()
    .trim()
    .min(1, 'Podaj tytuł zgłoszenia')
    .max(300, 'Tytuł może mieć maks. 300 znaków'),
  category: z.string().min(1, 'Wybierz kategorię usterki'),
  description: z
    .string()
    .trim()
    .min(20, 'Opis musi mieć min. 20 znaków! Opisz problem dokładniej.'),
  address: z.string().max(300, 'Adres może mieć maks. 300 znaków'),
  location: z.object(
    {
      lat: z.number(),
      lng: z.number(),
    },
    { error: 'Wskaż lokalizację: kliknij na mapie, użyj swojej lokalizacji albo wpisz adres.' },
  ),
  radius: z
    .string()
    .refine(
      (v) => v === '' || (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 10000),
      'Promień to liczba od 1 do 10000 metrów',
    ),
  photos: z.array(z.string()).max(MAX_PHOTOS),
});

// Automatyczne tłumaczenie współrzędnych na adres (OpenStreetMap Nominatim)
const getAddressFromCoords = async (lat, lng, setValue) => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
    );
    const data = await response.json();
    if (data && data.display_name) {
      setValue('address', data.display_name, { shouldValidate: true });
    }
  } catch (error) {
    console.error('Błąd pobierania adresu z Nominatim:', error);
  }
};

// REQ001 AC-02: wpisany adres -> współrzędne (geokodowanie, OpenStreetMap Nominatim)
const getCoordsFromAddress = async (address) => {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`,
  );
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const [hit] = await response.json();
  return hit ? { lat: Number(hit.lat), lng: Number(hit.lon) } : null;
};

// Mapowanie błędów walidacji z serwera na pola formularza
const SERVER_FIELDS = {
  tytul: 'title',
  opis: 'description',
  kategoriaKod: 'category',
  adresTekstowy: 'address',
  promienMetrow: 'radius',
  szerokoscGeograficzna: 'location',
  dlugoscGeograficzna: 'location',
};

function LocationMarker({ position, setValue }) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      setValue('location', { lat, lng }, { shouldValidate: true });
      getAddressFromCoords(lat, lng, setValue);
    },
  });

  return position ? <Marker position={[position.lat, position.lng]} /> : null;
}

function MapCenterUpdater({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.flyTo([position.lat, position.lng], 16, { duration: 0.8 });
    }
  }, [position, map]);

  return null;
}

export default function ReportForm() {
  // Diagram: Sprawdź status konta mieszkańca, zanim formularz zostanie udostępniony
  const { email, konto, isLoading, error } = useKontoMieszkanca();

  if (isLoading) {
    return <p className="text-sm text-slate-500">Sprawdzanie statusu konta…</p>;
  }
  if (error) {
    return (
      <p role="alert" className="text-sm text-red-700">
        {error.message}
      </p>
    );
  }

  const message = accountBlockMessage(konto);
  if (!message) return <ReportFormFields email={email} />;

  return (
    <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8 space-y-4">
      <p role="alert" className="text-sm font-semibold text-red-700">
        {message}
      </p>
      <Link to="/mieszkaniec" className="text-sm font-semibold text-blue-600">
        Powrót do mapy
      </Link>
    </div>
  );
}

function ReportFormFields({ email }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [createdNumber, setCreatedNumber] = useState(null);
  const [supportedNumber, setSupportedNumber] = useState(null);
  const [locationMessage, setLocationMessage] = useState(null);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [similarRequest, setSimilarRequest] = useState(null);
  const { data: categories = [] } = useQuery({
    queryKey: ['kategorie'],
    queryFn: residentApi.listKategorie,
  });
  const activeCategories = categories.filter((cat) => cat.czyAktywna);
  const [isSending, setIsSending] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [isLocating, setIsLocating] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      title: '',
      category: '',
      description: '',
      address: '',
      radius: '',
      photos: [],
    },
  });

  const values = watch();
  const { location, category, radius, address } = values;
  const photos = values.photos ?? [];
  const [photoError, setPhotoError] = useState(null);

  // REQ001 AC-01: przycisk nieaktywny, dopóki brakuje wymaganych pól
  const check = schema.safeParse(values);
  const missing = check.success
    ? []
    : [...new Set(check.error.issues.map((i) => FIELD_NAMES[i.path[0]]))];

  const NO_GPS_MESSAGE =
    'Brak dostępu do lokalizacji – wskaż punkt na mapie lub wpisz adres.';

  // Diagram: zgoda przeglądarki -> współrzędne z GPS albo komunikat o braku dostępu
  const handleUseGps = () => {
    setLocationMessage(null);
    if (!('geolocation' in navigator)) {
      setLocationMessage(NO_GPS_MESSAGE);
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setValue(
          'location',
          { lat: latitude, lng: longitude },
          { shouldValidate: true },
        );
        getAddressFromCoords(latitude, longitude, setValue);
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        setLocationMessage(NO_GPS_MESSAGE);
      },
    );
  };

  // Diagram: Wpisz adres -> geokodowanie -> pinezka albo „nie znaleziono adresu”
  const handleFindAddress = async () => {
    const query = (address ?? '').trim();
    setLocationMessage(null);
    if (!query) {
      setLocationMessage('Wpisz adres usterki, aby go wyszukać.');
      return;
    }
    setIsGeocoding(true);
    try {
      const coords = await getCoordsFromAddress(query);
      if (coords) {
        setValue('location', coords, { shouldValidate: true });
      } else {
        setLocationMessage('Nie znaleziono podanego adresu.');
      }
    } catch {
      setLocationMessage('Nie udało się wyszukać adresu. Wskaż punkt na mapie.');
    } finally {
      setIsGeocoding(false);
    }
  };

  // Po postawieniu pinezki komunikat o lokalizacji przestaje być aktualny
  useEffect(() => {
    if (location) setLocationMessage(null);
  }, [location]);

  // REQ001 AC-09: wyszukiwanie podobnych dopiero po kliknięciu przycisku
  const canCheckSimilar = Boolean(category && location);
  const similarIsCurrent =
    similarRequest &&
    similarRequest.category === category &&
    similarRequest.location === location;

  // REQ001 AC-04/05: do 3 plików JPG/PNG, każdy do 5 MB
  const handlePhotoChange = async (e) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    const problems = [];
    const accepted = [];

    for (const file of files) {
      if (!PHOTO_TYPES.includes(file.type)) {
        problems.push(`${file.name}: dozwolone są tylko JPG i PNG.`);
      } else if (file.size > MAX_PHOTO_BYTES) {
        problems.push(`${file.name}: plik jest większy niż 5 MB.`);
      } else if (photos.length + accepted.length >= MAX_PHOTOS) {
        problems.push(`${file.name}: można dodać maksymalnie 3 zdjęcia.`);
      } else {
        accepted.push(await readAsDataUrl(file));
      }
    }

    setPhotoError(problems.join(' ') || null);
    if (accepted.length) {
      setValue('photos', [...photos, ...accepted], { shouldValidate: true });
    }
  };

  const removePhoto = (index) => {
    setPhotoError(null);
    setValue(
      'photos',
      photos.filter((_, i) => i !== index),
      { shouldValidate: true },
    );
  };

  const onSubmit = async (data) => {
    setSubmitError(null);
    setIsSending(true);
    try {
      const { numerReferencyjny } = await residentApi.zglos(email, {
        tytul: data.title,
        opis: data.description,
        kategoriaKod: data.category,
        szerokoscGeograficzna: data.location.lat,
        dlugoscGeograficzna: data.location.lng,
        adresTekstowy: data.address.trim() || undefined,
        promienMetrow: data.radius ? Number(data.radius) : undefined,
        zdjecia: data.photos,
      });
      await queryClient.invalidateQueries();
      // Diagram: Wyświetl potwierdzenie z numerem referencyjnym zgłoszenia
      setCreatedNumber(numerReferencyjny);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      // Diagram: błędy walidacji serwera wyświetlane przy polach formularza
      const fieldErrors = err?.fieldErrors ?? {};
      for (const [serverField, message] of Object.entries(fieldErrors)) {
        if (serverField === 'zdjecia') {
          setPhotoError(message);
        } else if (SERVER_FIELDS[serverField]) {
          setError(SERVER_FIELDS[serverField], { type: 'server', message });
        }
      }
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Nie udało się zapisać zgłoszenia.',
      );
      // Konto mogło zostać zablokowane w trakcie wypełniania (RB-03)
      queryClient.invalidateQueries({ queryKey: ['konto-mieszkanca'] });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSending(false);
    }
  };

  if (createdNumber || supportedNumber) {
    return (
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
          <div className="space-y-1">
            {createdNumber ? (
              <>
                <h1 className="text-xl font-bold text-slate-900">Zgłoszenie zostało wysłane</h1>
                <p className="text-sm text-slate-700">
                  Numer referencyjny: <strong className="font-mono">{createdNumber}</strong>
                </p>
                <p className="text-sm text-slate-600">
                  Zgłoszenie ma status „Nowe” i czeka na weryfikację przez dyspozytora.
                </p>
              </>
            ) : (
              <>
                <h1 className="text-xl font-bold text-slate-900">Poparto istniejące zgłoszenie</h1>
                <p className="text-sm text-slate-700">
                  Poparłeś zgłoszenie <strong className="font-mono">{supportedNumber}</strong>.
                  Nowe zgłoszenie nie zostało utworzone.
                </p>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('/mieszkaniec')}
          className="text-sm font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
        >
          Wróć do mapy zgłoszeń
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Zgłoś nową usterkę
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Zgłoszenie trafi do weryfikacji przez dyspozytora miejskiego.
          </p>
        </div>

        <Link
          to="/mieszkaniec"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Powrót do mapy
        </Link>
      </div>

      {submitError && (
        <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3 text-red-800 text-sm">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Nie udało się wysłać zgłoszenia</p>
            <p>{submitError}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Tytuł */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">
            Tytuł zgłoszenia *
          </label>
          <input
            {...register('title')}
            placeholder="np. Głęboka dziura w jezdni przy przejściu dla pieszych"
            className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
          {errors.title && (
            <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>
          )}
        </div>

        {/* Kategoria pobierana dynamicznie ze słownika */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">
            Kategoria usterki *
          </label>
          <select
            {...register('category')}
            className="w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            <option value="">Wybierz kategorię...</option>
            {activeCategories.map((cat) => (
              <option key={cat.kodKategorii} value={cat.kodKategorii}>
                {cat.nazwa} ({cat.kodKategorii})
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="text-red-500 text-xs mt-1">
              {errors.category.message}
            </p>
          )}
        </div>

        {/* Opis */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">
            Szczegółowy opis problemu *
          </label>
          <textarea
            {...register('description')}
            rows={4}
            placeholder="Opisz dokładnie charakter usterki, jej rozmiary oraz ewentualne zagrożenie..."
            className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
          {errors.description && (
            <p className="text-red-500 text-xs mt-1">
              {errors.description.message}
            </p>
          )}
        </div>

        {/* Lokalizacja: Adres + GPS + Mapa */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Adres usterki
              </label>
              <input
                {...register('address')}
                placeholder="Wpisz adres i kliknij „Znajdź adres”…"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleFindAddress();
                  }
                }}
                className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleFindAddress}
              disabled={isGeocoding}
              className="bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 text-slate-800 px-4 py-2.5 rounded-lg text-sm font-semibold transition inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              {isGeocoding ? 'Szukanie...' : 'Znajdź adres'}
            </button>

            <button
              type="button"
              onClick={handleUseGps}
              disabled={isLocating}
              className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <MapPin className="w-4 h-4" />
              {isLocating ? 'Lokalizowanie...' : 'Użyj mojej lokalizacji'}
            </button>
          </div>

          {locationMessage && (
            <p role="alert" className="text-amber-700 text-xs font-semibold">
              {locationMessage}
            </p>
          )}

          {errors.address && (
            <p className="text-red-500 text-xs">{errors.address.message}</p>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Kliknij na mapie, aby ustawić dokładną pinezkę:
            </label>
            <div className="h-64 w-full rounded-lg border border-slate-300 overflow-hidden relative z-0">
              <MapContainer
                center={WROCLAW_CENTER}
                zoom={13}
                className="h-full w-full"
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution="&copy; OpenStreetMap"
                />
                <LocationMarker position={location} setValue={setValue} />
                <MapCenterUpdater position={location} />
                {location && Number(radius) > 0 && Number(radius) <= 10000 && (
                  <Circle
                    center={[location.lat, location.lng]}
                    radius={Number(radius)}
                  />
                )}
              </MapContainer>
            </div>
            {location && (
              <p className="text-[11px] font-mono text-slate-500 mt-1">
                Wybrane współrzędne: {location.lat.toFixed(5)},{' '}
                {location.lng.toFixed(5)}
              </p>
            )}
            {errors.location && (
              <p className="text-red-500 text-xs mt-1 font-semibold">
                {errors.location.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="radius"
            className="block text-sm font-semibold text-slate-700 mb-1"
          >
            Promień obszaru w metrach (opcjonalnie)
          </label>
          <input
            id="radius"
            inputMode="numeric"
            {...register('radius')}
            placeholder="np. 50, gdy problem obejmuje fragment ulicy"
            className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
          {errors.radius && (
            <p className="text-red-500 text-xs mt-1">{errors.radius.message}</p>
          )}
        </div>

        {/* REQ001 AC-09: „Sprawdź podobne zgłoszenia” */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setSimilarRequest({ category, location })}
            disabled={!canCheckSimilar}
            className="inline-flex items-center gap-2 border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-50 disabled:cursor-default text-amber-900 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer"
          >
            <Search className="w-4 h-4" />
            Sprawdź podobne zgłoszenia
          </button>
          {!canCheckSimilar && (
            <p className="text-xs text-slate-500">
              Wybierz kategorię i wskaż lokalizację, aby sprawdzić podobne zgłoszenia.
            </p>
          )}
          {similarIsCurrent && (
            <SimilarReports
              email={email}
              category={similarRequest.category}
              location={similarRequest.location}
              onSupported={setSupportedNumber}
            />
          )}
        </div>

        {/* Zdjęcia (opcjonalne) */}
        <div>
          <p className="block text-sm font-semibold text-slate-700 mb-1">
            Zdjęcia dokumentujące usterkę (opcjonalne, {photos.length}/{MAX_PHOTOS})
          </p>
          {photos.length < MAX_PHOTOS && (
            <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-lg p-4 text-sm text-slate-600 cursor-pointer transition bg-slate-50/50">
              <Upload className="w-4 h-4 text-slate-500" />
              <span>Wybierz pliki graficzne (JPG, PNG, do 5 MB)</span>
              <input
                type="file"
                accept="image/jpeg,image/png"
                multiple
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
          )}
          {photoError && (
            <p role="alert" className="text-red-500 text-xs mt-1">
              {photoError}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            {photos.map((src, index) => (
              <div key={index} className="mt-3 relative inline-block">
                <img
                  src={src}
                  alt={`Podgląd usterki ${index + 1}`}
                  className="h-32 w-48 object-cover rounded-lg border border-slate-300"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  title="Usuń zdjęcie"
                  className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1 shadow hover:bg-red-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Przycisk wysłania */}
        <div className="pt-2 flex flex-col items-end gap-2">
          {missing.length > 0 && (
            <p className="text-xs text-slate-500">
              Brakuje: {missing.join(', ')}.
            </p>
          )}
          <button
            type="submit"
            disabled={isSending || !check.success}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2.5 rounded-lg transition shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-default"
          >
            <Send className="w-4 h-4" />
            Wyślij zgłoszenie
          </button>
        </div>
      </form>
    </div>
  );
}