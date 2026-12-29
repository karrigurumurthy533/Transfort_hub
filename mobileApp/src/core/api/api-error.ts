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
    const data: unknown = error.response?.data;
    const payload =
      typeof data === 'object' && data !== null
        ? (data as { message?: unknown; error?: { message?: unknown }; code?: unknown })
        : undefined;
    const message =
      (typeof payload?.message === 'string' && payload.message) ||
      (typeof payload?.error?.message === 'string' && payload.error.message) ||
      error.message ||
      'The request could not be completed.';

    return new ApiError(message, {
      status: error.response?.status,
      code: typeof payload?.code === 'string' ? payload.code : error.code,
      details: data,
    });
  }

  return new ApiError(error instanceof Error ? error.message : 'An unexpected error occurred.');
}