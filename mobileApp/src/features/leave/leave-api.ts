import { toApiError } from '@/core/api/api-error';
import { apiClient } from '@/core/api/api-client';
import { API_ENDPOINTS } from '@/core/api/endpoints';

export type ApplyLeaveInput = {
  start_date: string;
  end_date: string;
  reason: string;
  leave_type: 'Annual' | 'Sick' | 'Personal' | 'Other';
};

export type DriverLeave = {
  id: string;
  start_date: string;
  end_date: string;
  leave_type: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | string;
};

export async function applyForLeave(input: ApplyLeaveInput): Promise<DriverLeave> {
  try {
    const response = await apiClient.post<{ leave: DriverLeave }>(API_ENDPOINTS.driverApplyForLeave, input);
    return response.data.leave;
  } catch (error) {
    throw toApiError(error);
  }
}

export async function listMyLeaves(): Promise<DriverLeave[]> {
  try {
    const response = await apiClient.get<{ leaves: DriverLeave[] }>(API_ENDPOINTS.driverListLeaves);
    return response.data.leaves ?? [];
  } catch (error) {
    throw toApiError(error);
  }
}
