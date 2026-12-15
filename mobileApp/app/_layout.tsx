import '@/services/tracking-service';
import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/core/auth/auth-provider';
import { queryClient } from '@/core/config/query-client';
import { RegistrationProvider } from '@/features/registration/registration-context';
import { LegalAgreementProvider } from '@/features/legal-agreements/legal-agreement-context';
import { AppRoot } from '@/app-root';

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RegistrationProvider>
          <LegalAgreementProvider>
            <AppRoot />
          </LegalAgreementProvider>
        </RegistrationProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
