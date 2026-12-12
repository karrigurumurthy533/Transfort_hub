const configuredApiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');
const apiBaseUrl = configuredApiBaseUrl?.replace(/\/api\/v1$/i, '');

export const env = {
  apiBaseUrl: apiBaseUrl || undefined,
} as const;
