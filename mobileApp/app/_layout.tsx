import { Stack } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '@/core/auth/auth-provider';
import { queryClient } from '@/core/config/query-client';
import { RegistrationProvider } from '@/features/registration/registration-context';
import { colors } from '@/theme/colors';
import { AppRoot } from '@/app-root';

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RegistrationProvider>
          <AppRoot />
        </RegistrationProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
