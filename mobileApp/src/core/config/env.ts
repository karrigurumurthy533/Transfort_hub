const configuredApiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');
const apiBaseUrl = configuredApiBaseUrl?.replace(/\/api\/v1$/i, '');

export const env = {
  apiBaseUrl: apiBaseUrl || undefined,
  mapStyleUrl: process.env.EXPO_PUBLIC_MAP_STYLE_URL?.trim() || undefined,
  routingApiUrl: process.env.EXPO_PUBLIC_ROUTING_API_URL?.trim().replace(/\/+$/, '') || undefined,
} as const;
