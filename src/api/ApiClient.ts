import type { PriorytetZgloszenia, StatusZgloszenia } from '../domain/enums';
import type {
    Aktor,
    FieldErrors,
    ZmianaStatusuInput,
} from '../domain/rules/statusRules';
import type {
    JednostkaOdpowiedzialna,
    KategoriaUsterki,
    KomunikatZewnetrznyDto,
    PracownikObslugi,
    ZgloszenieDto,
    ZrodloZewnetrzne,
} from '../domain/types';

export type { Aktor, FieldErrors, ZmianaStatusuInput };

export interface ZgloszeniaFilter {
    statusy?: StatusZgloszenia[];
    jednostkaSkrot?: string;
    priorytety?: PriorytetZgloszenia[];
    kategoriaKod?: string;
    q?: string;
}

export interface KandydatKomunikat {
    komunikat: KomunikatZewnetrznyDto;
    odlegloscMetry: number;
    zgodnyRodzajMediow: boolean;
}

export type ApiErrorCode = 'VALIDATION' | 'FORBIDDEN' | 'NOT_FOUND';

export class ApiError extends Error {
    readonly code: ApiErrorCode;
    readonly fieldErrors: FieldErrors;

    constructor(code: ApiErrorCode, message: string, fieldErrors: FieldErrors = {}) {
        super(message);
        this.name = 'ApiError';
        this.code = code;
        this.fieldErrors = fieldErrors;
    }
}

export interface ApiClient {
    listPracownicy(): Promise<PracownikObslugi[]>;
    listJednostki(): Promise<JednostkaOdpowiedzialna[]>;
    listKategorie(): Promise<KategoriaUsterki[]>;
    listZrodla(): Promise<ZrodloZewnetrzne[]>;
    listZgloszenia(filter: ZgloszeniaFilter, aktor: Aktor): Promise<ZgloszenieDto[]>;
    getZgloszenie(numer: string, aktor: Aktor): Promise<ZgloszenieDto>;
    changeStatus(aktor: Aktor, input: ZmianaStatusuInput): Promise<ZgloszenieDto>;
    listKomunikatyZewnetrzne(): Promise<KomunikatZewnetrznyDto[]>;
    findKomunikatyWZasiegu(numer: string, aktor: Aktor): Promise<KandydatKomunikat[]>;
    linkKomunikat(
        aktor: Aktor,
        numer: string,
        idZewnetrzneDostawcy: string,
    ): Promise<ZgloszenieDto>;
    resetDemo(): Promise<void>;
}