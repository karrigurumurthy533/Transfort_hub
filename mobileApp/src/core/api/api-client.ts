import { create, isAxiosError } from 'axios';
import { env } from '@/core/config/env';
import { ApiError } from '@/core/api/api-error';
let accessToken: string | null = null;
export function setApiAccessToken(token: string | null): void { accessToken = token; }
export const apiClient = create({ baseURL: env.apiBaseUrl, timeout: 15_000, headers: { Accept: 'application/json', 'Content-Type': 'application/json' } });
const requestStartedAt = new WeakMap<object, number>();

function safeRequestUrl(config: { url?: string; baseURL?: string; params?: unknown }): string {
  try {
    const resolved = apiClient.getUri(config);
    const parsed = new URL(resolved, config.baseURL || env.apiBaseUrl);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return config.url || '<unresolved>';
  }
}

console.info('[api] configured base URL', env.apiBaseUrl || null);

apiClient.interceptors.request.use((config) => {
  if (!env.apiBaseUrl) return Promise.reject(new ApiError(env.apiConfigError || 'The API URL is not configured.'));
  if (accessToken) config.headers.Authorization = 'Bearer ' + accessToken;
  requestStartedAt.set(config, Date.now());
  console.info('[api] request', {
    method: (config.method || 'GET').toUpperCase(),
    url: safeRequestUrl(config),
    timeoutMs: config.timeout ?? apiClient.defaults.timeout ?? null,
  });
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    console.info('[api] response', {
      method: (response.config.method || 'GET').toUpperCase(),
      url: safeRequestUrl(response.config),
      status: response.status,
      durationMs: Date.now() - (requestStartedAt.get(response.config) ?? Date.now()),
    });
    return response;
  },
  (error: unknown) => {
    if (isAxiosError(error)) {
      const config = error.config;
      console.warn('[api] failure', {
        method: (config?.method || 'GET').toUpperCase(),
        url: config ? safeRequestUrl(config) : '<unresolved>',
        status: error.response?.status ?? null,
        timeoutMs: config?.timeout ?? apiClient.defaults.timeout ?? null,
        durationMs: config ? Date.now() - (requestStartedAt.get(config) ?? Date.now()) : null,
        errorType: error.name,
        errorCode: error.code ?? null,
        timedOut: error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT',
      });
    } else {
      console.warn('[api] failure', {
        errorType: error instanceof Error ? error.name : typeof error,
      });
    }
    return Promise.reject(error);
  },
);
