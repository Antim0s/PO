import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Aktor, ZgloszeniaFilter, ZmianaStatusuInput } from './ApiClient';
import { useApi } from './ApiProvider';
import { queryKeys } from './queryKeys';
import { useSession } from '../session/SessionContext';

export function usePracownicy() {
    const api = useApi();
    return useQuery({
        queryKey: queryKeys.pracownicy,
        queryFn: () => api.listPracownicy(),
    });
}

export function useJednostki() {
    const api = useApi();
    return useQuery({
        queryKey: queryKeys.jednostki,
        queryFn: () => api.listJednostki(),
    });
}

export function useKategorie() {
    const api = useApi();
    return useQuery({
        queryKey: queryKeys.kategorie,
        queryFn: () => api.listKategorie(),
    });
}

export function useZrodla() {
    const api = useApi();
    return useQuery({
        queryKey: queryKeys.zrodla,
        queryFn: () => api.listZrodla(),
    });
}

export function useZgloszenia(filter: ZgloszeniaFilter, aktor?: Aktor) {
    const api = useApi();
    return useQuery({
        queryKey: queryKeys.zgloszenia(filter, aktor),
        queryFn: () => api.listZgloszenia(filter, aktor as Aktor),
        enabled: Boolean(aktor),
    });
}

export function useZgloszenie(numer: string | undefined) {
    const api = useApi();
    const { aktor } = useSession();
    return useQuery({
        queryKey: queryKeys.zgloszenie(numer ?? ''),
        queryFn: () => api.getZgloszenie(numer ?? '', aktor as Aktor),
        enabled: Boolean(numer) && Boolean(aktor),
    });
}

export function useKomunikatyZewnetrzne(enabled: boolean = true) {
    const api = useApi();
    return useQuery({
        queryKey: queryKeys.komunikaty,
        queryFn: () => api.listKomunikatyZewnetrzne(),
        enabled,
    });
}

export function useKomunikatyWZasiegu(numer: string | undefined, enabled: boolean) {
    const api = useApi();
    const { aktor } = useSession();
    return useQuery({
        queryKey: queryKeys.kandydaciKomunikaty(numer ?? ''),
        queryFn: () => api.findKomunikatyWZasiegu(numer ?? '', aktor as Aktor),
        enabled: Boolean(numer) && Boolean(aktor) && enabled,
    });
}

export function useChangeStatus() {
    const api = useApi();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ aktor, input }: { aktor: Aktor; input: ZmianaStatusuInput }) =>
            api.changeStatus(aktor, input),
        onSuccess: async (_data, variables) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.zgloszeniaAll }),
                queryClient.invalidateQueries({
                    queryKey: queryKeys.zgloszenie(variables.input.numer),
                }),
                queryClient.invalidateQueries({ queryKey: queryKeys.komunikaty }),
            ]);
        },
    });
}

export function useLinkKomunikat() {
    const api = useApi();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
                         aktor,
                         numer,
                         idZewnetrzneDostawcy,
                     }: {
            aktor: Aktor;
            numer: string;
            idZewnetrzneDostawcy: string;
        }) => api.linkKomunikat(aktor, numer, idZewnetrzneDostawcy),
        onSuccess: async (_data, variables) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.zgloszeniaAll }),
                queryClient.invalidateQueries({
                    queryKey: queryKeys.zgloszenie(variables.numer),
                }),
                queryClient.invalidateQueries({ queryKey: queryKeys.komunikaty }),
            ]);
        },
    });
}

export function useResetDemo() {
    const api = useApi();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => api.resetDemo(),
        onSuccess: async () => {
            await queryClient.invalidateQueries();
        },
    });
}