export type AuthRole = 'admin' | 'project_manager' | 'unit_manager' | 'driver';

export interface AuthenticatedUser {
  id: string;
  role: AuthRole;
}