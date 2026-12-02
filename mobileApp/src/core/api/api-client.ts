import { create } from 'axios';
import { env } from '@/core/config/env';
let accessToken: string | null = null;
export function setApiAccessToken(token: string | null): void { accessToken = token; }
export const apiClient = create({ baseURL: env.apiBaseUrl, timeout: 15_000, headers: { Accept: 'application/json', 'Content-Type': 'application/json' } });
apiClient.interceptors.request.use((config) => { if (accessToken) config.headers.Authorization = 'Bearer ' + accessToken; return config; });