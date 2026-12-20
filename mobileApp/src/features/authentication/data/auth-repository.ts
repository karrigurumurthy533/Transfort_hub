import type { AuthCredentials, AuthSession } from '@/features/authentication/domain/auth-credentials';

/**
 * Contract for the future sign-in integration.
 * No endpoint is called until the existing Server API has been inspected.
 */
export interface AuthRepository {
  signIn(credentials: AuthCredentials): Promise<AuthSession>;
}