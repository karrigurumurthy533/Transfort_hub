import { ApiError, toApiError } from '@/core/api/api-error';
import { apiClient } from '@/core/api/api-client';
import { API_ENDPOINTS } from '@/core/api/endpoints';

type SendOtpResponse = {
  message: string;
  expires_in_seconds: number;
  preview_otp?: string;
  delivery: string;
};

type VerifyOtpResponse = {
  access_token: string;
  expires_at: string;
  user: {
    kyc_status: string;
    registration_step?: string;
  };
};

export async function sendDriverLoginOtp(mobileNumber: string): Promise<SendOtpResponse> {
  try {
    const response = await apiClient.post<SendOtpResponse>(API_ENDPOINTS.driverSendLoginOtp, {
      mobile_number: mobileNumber.replace(/\D/g, ''),
    });
    return response.data;
  } catch (error) {
    throw toApiError(error);
  }
}

export async function verifyDriverLoginOtp(mobileNumber: string, otp: string): Promise<VerifyOtpResponse> {
  try {
    const response = await apiClient.post<VerifyOtpResponse>(API_ENDPOINTS.driverVerifyOtp, {
      mobile_number: mobileNumber.replace(/\D/g, ''),
      otp,
    });
    if (!response.data.access_token) throw new ApiError('The server did not return a sign-in token.');
    return response.data;
  } catch (error) {
    throw toApiError(error);
  }
}
