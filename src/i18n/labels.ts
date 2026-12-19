import type {
    PoziomWeryfikacji,
    PriorytetZgloszenia,
    RodzajMediow,
    RolaPracownika,
    StatusZgloszenia,
    StatusZrodlaZewnetrznego,
    TypKomunikatuZewnetrznego,
} from '../domain/enums';

export type BadgeTone =
    | 'slate'
    | 'blue'
    | 'amber'
    | 'indigo'
    | 'emerald'
    | 'rose'
    | 'purple';

export interface EnumMeta {
    label: string;
    tone: BadgeTone;
}

export const BADGE_TONE_CLASSES: Record<BadgeTone, string> = {
    slate: 'bg-slate-100 text-slate-700 ring-slate-300',
    blue: 'bg-blue-50 text-blue-700 ring-blue-300',
    amber: 'bg-amber-50 text-amber-800 ring-amber-300',
    indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-300',
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-300',
    rose: 'bg-rose-50 text-rose-700 ring-rose-300',
    purple: 'bg-purple-50 text-purple-700 ring-purple-300',
};

export const STATUS_ZGLOSZENIA_META: Record<StatusZgloszenia, EnumMeta> = {
    NOWE: { label: 'Nowe', tone: 'blue' },
    ZWERYFIKOWANE: { label: 'Zweryfikowane', tone: 'indigo' },
    PRZYJETE_DO_REALIZACJI: { label: 'Przyjęte do realizacji', tone: 'amber' },
    W_TRAKCIE_NAPRAWY: { label: 'W trakcie naprawy', tone: 'purple' },
    ROZWIAZANE: { label: 'Rozwiązane', tone: 'emerald' },
    ODRZUCONE: { label: 'Odrzucone', tone: 'rose' },
    DUPLIKAT: { label: 'Duplikat', tone: 'slate' },
};

export const PRIORYTET_ZGLOSZENIA_META: Record<PriorytetZgloszenia, EnumMeta> = {
    NISKI: { label: 'Niski', tone: 'slate' },
    STANDARDOWY: { label: 'Standardowy', tone: 'blue' },
    WYSOKI: { label: 'Wysoki', tone: 'amber' },
    KRYTYCZNY: { label: 'Krytyczny', tone: 'rose' },
};

export const RODZAJ_MEDIOW_META: Record<RodzajMediow, EnumMeta> = {
    ENERGIA_ELEKTRYCZNA: { label: 'Energia elektryczna', tone: 'amber' },
    WODOCIAGI_I_KANALIZACJA: { label: 'Wodociągi i kanalizacja', tone: 'blue' },
    CIEPLOWNICTWO: { label: 'Ciepłownictwo', tone: 'rose' },
    OSWIETLENIE_ULICZNE: { label: 'Oświetlenie uliczne', tone: 'indigo' },
    INFRASTRUKTURA_DROGOWA: { label: 'Infrastruktura drogowa', tone: 'slate' },
    INNE: { label: 'Inne media', tone: 'purple' },
};

export const TYP_KOMUNIKATU_META: Record<TypKomunikatuZewnetrznego, EnumMeta> = {
    PLANOWANE_WYLACZENIE: { label: 'Planowane wyłączenie', tone: 'amber' },
    AWARIA_SIECIOWA: { label: 'Awaria sieciowa', tone: 'rose' },
};

export const ROLA_PRACOWNIKA_META: Record<RolaPracownika, EnumMeta> = {
    DYSPOZYTOR: { label: 'Dyspozytor', tone: 'indigo' },
    PRZEDSTAWICIEL_SLUZB: { label: 'Przedstawiciel służb', tone: 'emerald' },
    ADMINISTRATOR: { label: 'Administrator', tone: 'slate' },
};

export const POZIOM_WERYFIKACJI_META: Record<PoziomWeryfikacji, EnumMeta> = {
    EMAIL_PODSTAWOWY: { label: 'E-mail podstawowy (waga 1)', tone: 'slate' },
    ZEWNETRZNY_IDP_ZWERYFIKOWANY: {
        label: 'Tożsamość zweryfikowana IdP (waga 2)',
        tone: 'emerald',
    },
};

export const STATUS_ZRODLA_META: Record<StatusZrodlaZewnetrznego, EnumMeta> = {
    AKTYWNE_OK: { label: 'Aktywne (OK)', tone: 'emerald' },
    BLAD_POLACZENIA_DANE_ZBUFOROWANE: {
        label: 'Błąd połączenia (dane zbuforowane)',
        tone: 'amber',
    },
    WYLACZONE: { label: 'Wyłączone', tone: 'slate' },
};