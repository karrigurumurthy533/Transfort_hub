import { isAxiosError } from 'axios';

export class ApiError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(message: string, options: { status?: number; code?: string; details?: unknown } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
  }
}

export function toApiError(error: unknown): ApiError {
  if (isAxiosError(error)) {
    const code = error.code;
    if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') {
      return new ApiError('The server took too long to respond. Check your connection and try again.', { code });
    }
    if (code === 'ENOTFOUND' || code === 'EAI_AGAIN' || code === 'ECONNREFUSED' || code === 'EHOSTUNREACH' || code === 'ENETUNREACH') {
      return new ApiError('Cannot connect to the API server. Check the API URL, network, and whether the backend is running.', { code });
    }
    if (code === 'ERR_NETWORK') {
      return new ApiError('Cannot reach the API server. Check DNS, backend availability, device network, firewall, and Android cleartext settings for local HTTP.', { code });
    }

    const data: unknown = error.response?.data;
    const payload =
      typeof data === 'object' && data !== null
        ? (data as { message?: unknown; error?: { message?: unknown }; code?: unknown })
        : undefined;
    const message =
      (typeof payload?.message === 'string' && payload.message) ||
      (typeof payload?.error?.message === 'string' && payload.error.message) ||
      (error.response?.status === 404 ? 'The API endpoint was not found. Check that the backend URL and /api/v1 path are correct.' : undefined) ||
      (error.response?.status === 401 ? 'The server rejected the sign-in request. Check the account details and try again.' : undefined) ||
      (error.response?.status === 403 ? 'The server does not allow this request.' : undefined) ||
      (error.response?.status === 429 ? 'Too many requests. Wait a moment and try again.' : undefined) ||
      (error.response?.status && error.response.status >= 500 ? 'The API server failed to process the request. Try again shortly.' : undefined) ||
      (!error.response ? 'Network request failed. Check the API URL and backend. On a physical Android phone, use your computer LAN IP instead of localhost; local HTTP also requires the development Android build.' : undefined) ||
      error.message || 'The request could not be completed.';

    return new ApiError(message, {
      status: error.response?.status,
      code: typeof payload?.code === 'string' ? payload.code : error.code,
      details: data,
    });
  }

  return new ApiError(error instanceof Error ? error.message : 'An unexpected error occurred.');
}
