const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const configuredAppEnv = process.env.EXPO_PUBLIC_APP_ENV;
const isProductionBuild = configuredAppEnv
  ? configuredAppEnv === 'production'
  : process.env.NODE_ENV === 'production';

function getApiBaseUrl(value: string | undefined): { url?: string; error?: string } {
  if (!value) {
    return {
      error: isProductionBuild
        ? 'Production API URL is missing. Set EXPO_PUBLIC_API_URL to the HTTPS production backend.'
        : 'API URL is missing. Set EXPO_PUBLIC_API_URL in mobileApp/.env.development or .env.local.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(value.trim());
  } catch {
    return { error: 'EXPO_PUBLIC_API_URL must be a valid absolute HTTP or HTTPS URL.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { error: 'EXPO_PUBLIC_API_URL must use HTTP or HTTPS.' };
  }

  const path = parsed.pathname.replace(/\/+$/, '');
  if (path && path.toLowerCase() !== '/api/v1') {
    return { error: 'Set EXPO_PUBLIC_API_URL to the backend origin, with no path other than optional /api/v1.' };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  const isLocalHost = hostname === 'localhost'
    || hostname === '0.0.0.0'
    || hostname === '127.0.0.1'
    || hostname === '::1'
    || hostname === '10.0.2.2'
    || hostname.endsWith('.local')
    || /^10\./.test(hostname)
    || /^192\.168\./.test(hostname)
    || /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
    || /^169\.254\./.test(hostname)
    || /^(fc|fd|fe80:)/.test(hostname);

  if (isProductionBuild && (parsed.protocol !== 'https:' || isLocalHost)) {
    return { error: 'Production builds require a public HTTPS API URL. Localhost and LAN addresses are not allowed.' };
  }

  return { url: parsed.origin };
}

const apiUrl = getApiBaseUrl(configuredApiUrl);

export const env = {
  apiBaseUrl: apiUrl.url,
  apiConfigError: apiUrl.error,
  mapStyleUrl: process.env.EXPO_PUBLIC_MAP_STYLE_URL?.trim() || undefined,
  routingApiUrl: process.env.EXPO_PUBLIC_ROUTING_API_URL?.trim().replace(/\/+$/, '') || undefined,
} as const;
