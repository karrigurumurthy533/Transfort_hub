export interface SignInCredentials {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  user_code: string;
  full_name: string;
  email: string;
  role: 'admin' | 'project_manager' | 'unit_manager' | 'driver';
  [key: string]: unknown;
}

export interface SignInResponse {
  message: string;
  token_type: 'Bearer';
  access_token: string;
  expires_at: string;
  user: AuthUser;
}

export interface ProjectManagerPayload {
  full_name: string;
  email: string;
  gender?: string;
  mobile_number?: string;
  full_address?: string;
  document_proofs?: Array<{
    document_type: 'aadhaar' | 'pan' | 'other';
    file_name: string;
    mime_type: string;
    data_url: string;
  }>;

}

export interface UnitManagerPayload extends ProjectManagerPayload {
  role: 'unit_manager';
  document_proofs?: Array<{
    document_type: 'aadhaar' | 'pan' | 'other';
    file_name: string;
    mime_type: string;
    data_url: string;
  }>;
}


export interface ServicePayload {
  service_name: string;
  location: string;
  status: 'Active' | 'Inactive';
  city: string;
  state: string;
  country: string;
  pincode: string;
}

export interface ServiceRecord extends ServicePayload {
  service_code: string;
}
export interface CreatedUserResponse {
  message: string;
  user: AuthUser;
}

export function signInApi(credentials: SignInCredentials): Promise<SignInResponse>;
export function signOutApi(accessToken?: string | null): Promise<void>;
export function createProjectManagerApi(payload: ProjectManagerPayload): Promise<CreatedUserResponse>;
export function createUnitManagerApi(payload: UnitManagerPayload): Promise<CreatedUserResponse>;
export function createServiceApi(payload: ServicePayload): Promise<{ service: ServiceRecord }>;
export function listServicesApi(): Promise<{ services: ServiceRecord[] }>;
export function changePasswordApi(payload: { current_password: string; new_password: string }): Promise<{ message: string }>;
export function requestPasswordResetApi(email: string): Promise<{ message: string }>;
export function resetPasswordApi(payload: { token: string; new_password: string }): Promise<{ message: string }>;



