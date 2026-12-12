import { ApiError, toApiError } from '@/core/api/api-error';
import { apiClient } from '@/core/api/api-client';
import { API_ENDPOINTS } from '@/core/api/endpoints';

export type VehicleRcFile = {
  name: string;
  uri: string;
  mimeType: string;
  size?: number;
};

export async function submitDriverVehicle(vehicleNumber: string, vehicleType: string, rcFile: VehicleRcFile): Promise<void> {
  if (rcFile.size != null && rcFile.size > 5 * 1024 * 1024) {
    throw new ApiError('RC file must be 5 MB or smaller.');
  }
  if (!['image/jpeg', 'image/png', 'application/pdf'].includes(rcFile.mimeType)) {
    throw new ApiError('Choose an RC as a JPG, PNG, or PDF file.');
  }

  const form = new FormData();
  form.append('vehicle_number', vehicleNumber.trim().toUpperCase());
  if (vehicleType.trim()) form.append('vehicle_type', vehicleType.trim());
  form.append('vehicle_rc', {
    uri: rcFile.uri,
    name: rcFile.name,
    type: rcFile.mimeType,
  } as unknown as Blob);

  try {
    await apiClient.post(API_ENDPOINTS.driverVehicle, form, {
      timeout: 60_000,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  } catch (error) {
    throw toApiError(error);
  }
}
