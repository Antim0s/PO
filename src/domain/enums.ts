export const STATUSY_ZGLOSZENIA = [
    'NOWE',
    'ZWERYFIKOWANE',
    'PRZYJETE_DO_REALIZACJI',
    'W_TRAKCIE_NAPRAWY',
    'ROZWIAZANE',
    'ODRZUCONE',
    'DUPLIKAT',
] as const;
export type StatusZgloszenia = (typeof STATUSY_ZGLOSZENIA)[number];

export const PRIORYTETY_ZGLOSZENIA = [
    'NISKI',
    'STANDARDOWY',
    'WYSOKI',
    'KRYTYCZNY',
] as const;
export type PriorytetZgloszenia = (typeof PRIORYTETY_ZGLOSZENIA)[number];

export const PRIORYTET_WAGA: Record<PriorytetZgloszenia, number> = {
    NISKI: 1,
    STANDARDOWY: 2,
    WYSOKI: 3,
    KRYTYCZNY: 4,
};

export const RODZAJE_MEDIOW = [
    'ENERGIA_ELEKTRYCZNA',
    'WODOCIAGI_I_KANALIZACJA',
    'CIEPLOWNICTWO',
    'OSWIETLENIE_ULICZNE',
    'INFRASTRUKTURA_DROGOWA',
    'INNE',
] as const;
export type RodzajMediow = (typeof RODZAJE_MEDIOW)[number];

export const TYPY_KOMUNIKATU_ZEWNETRZNEGO = [
    'PLANOWANE_WYLACZENIE',
    'AWARIA_SIECIOWA',
] as const;
export type TypKomunikatuZewnetrznego = (typeof TYPY_KOMUNIKATU_ZEWNETRZNEGO)[number];

export const ROLE_PRACOWNIKA = [
    'DYSPOZYTOR',
    'PRZEDSTAWICIEL_SLUZB',
    'ADMINISTRATOR',
] as const;
export type RolaPracownika = (typeof ROLE_PRACOWNIKA)[number];

export const POZIOMY_WERYFIKACJI = [
    'EMAIL_PODSTAWOWY',
    'ZEWNETRZNY_IDP_ZWERYFIKOWANY',
] as const;
export type PoziomWeryfikacji = (typeof POZIOMY_WERYFIKACJI)[number];

export const STATUSY_ZRODLA_ZEWNETRZNEGO = [
    'AKTYWNE_OK',
    'BLAD_POLACZENIA_DANE_ZBUFOROWANE',
    'WYLACZONE',
] as const;
export type StatusZrodlaZewnetrznego = (typeof STATUSY_ZRODLA_ZEWNETRZNEGO)[number];