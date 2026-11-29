import type { AuthenticatedUser } from './auth';

export {};

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      authUser?: AuthenticatedUser;
      authTokenHash?: string;
    }
  }
}