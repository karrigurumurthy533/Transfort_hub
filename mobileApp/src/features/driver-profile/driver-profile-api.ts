import { toApiError } from '@/core/api/api-error';
import { apiClient } from '@/core/api/api-client';
import { API_ENDPOINTS } from '@/core/api/endpoints';

export type DriverProfile = {
  user: {
    id: string;
    user_code: string;
    full_name: string;
    email: string;
    gender: string | null;
    role: string;
    mobile_number: string | null;
    full_address: string | null;
    date_of_birth: string | null;
    profile_photo_url: string | null;
    kyc_status: string;
    registration_step: string;
    joined_at?: string | null;
    [key: string]: unknown;
  };
  bank_details: {
    account_holder_name: string | null;
    account_number: string | null;
    account_number_last4?: string | null;
    ifsc_code: string | null;
    bank_name: string | null;
    branch_name: string | null;
    upi_id?: string | null;
  } | null;
  vehicle: {
    vehicle_number?: string | null;
    vehicle_type?: string | null;
    vehicle_model?: string | null;
    status?: string | null;
    rc_document_url?: string | null;
    rc_file_name?: string | null;
    rc_mime_type?: string | null;
    [key: string]: unknown;
  } | null;
  assigned_unit_manager: {
    id: string;
    full_name: string;
    user_code: string;
    mobile_number: string | null;
    email: string | null;
  } | null;
  documents_by_type: Record<string, DriverProfileDocument | undefined>;
};

export type DriverProfileDocument = {
  id: string;
  document_type: string;
  file_name: string | null;
  mime_type: string | null;
  url: string | null;
  verification_status: string;
  rejection_reason: string | null;
};

export type DriverBankDetailsInput = {
  account_holder_name: string;
  account_number?: string;
  ifsc_code: string;
  bank_name: string;
  branch_name?: string;
};

export type DriverPersonalInformationInput = {
  full_name: string;
  email: string;
  mobile_number: string;
  gender: string;
  date_of_birth: string;
  full_address: string;
};

export async function getDriverProfile(): Promise<DriverProfile> {
  try {
    const response = await apiClient.get<DriverProfile>(API_ENDPOINTS.driverProfile);
    return response.data;
  } catch (error) {
    throw toApiError(error);
  }
}

export async function saveDriverBankDetails(details: DriverBankDetailsInput): Promise<void> {
  try {
    await apiClient.patch(API_ENDPOINTS.driverUpdateProfile, details);
  } catch (error) {
    throw toApiError(error);
  }
}

export async function saveDriverPersonalInformation(details: DriverPersonalInformationInput): Promise<void> {
  try {
    await apiClient.patch(API_ENDPOINTS.driverUpdateProfile, details);
  } catch (error) {
    throw toApiError(error);
  }
}
