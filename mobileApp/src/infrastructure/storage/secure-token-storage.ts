import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { ACCESS_TOKEN_STORAGE_KEY } from '@/core/constants/storage';

export async function readAccessToken(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  return SecureStore.getItemAsync(ACCESS_TOKEN_STORAGE_KEY);
}

export async function writeAccessToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    throw new Error('Secure token storage is unavailable on web.');
  }
  await SecureStore.setItemAsync(ACCESS_TOKEN_STORAGE_KEY, token);
}

export async function deleteAccessToken(): Promise<void> {
  if (Platform.OS === 'web') return;
  await SecureStore.deleteItemAsync(ACCESS_TOKEN_STORAGE_KEY);
}