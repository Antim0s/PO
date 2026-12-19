import { createContext, useContext, type ReactNode } from 'react';
import type { ApiClient } from './ApiClient';
import { httpApi } from './http/httpApi';

const ApiContext = createContext<ApiClient>(httpApi);

export interface ApiProviderProps {
    client?: ApiClient;
    children: ReactNode;
}

export function ApiProvider({ client = httpApi, children }: ApiProviderProps) {
    return <ApiContext.Provider value={client}>{children}</ApiContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApi(): ApiClient {
    return useContext(ApiContext);
}