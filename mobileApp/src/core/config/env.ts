const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export const env = {
  apiBaseUrl: apiBaseUrl || undefined,
} as const;