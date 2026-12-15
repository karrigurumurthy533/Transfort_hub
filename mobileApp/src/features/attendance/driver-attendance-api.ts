import { toApiError } from '@/core/api/api-error';
import { apiClient } from '@/core/api/api-client';
import { API_ENDPOINTS } from '@/core/api/endpoints';

export type DriverAttendance = {
  id: string;
  attendance_date: string;
  check_in_at: string;
  punctuality_status: 'on_time' | 'late';
  hours_late: number;
  minutes_late: number;
  check_out_at: string | null;
  duration_seconds: number | null;
};

type AttendanceResponse = { message: string; attendance: DriverAttendance };
type AttendanceHistoryResponse = { attendance: DriverAttendance[] };

export async function getDriverAttendanceHistory(from: string, to: string): Promise<DriverAttendance[]> {
  try {
    const response = await apiClient.get<AttendanceHistoryResponse>(API_ENDPOINTS.driverAttendanceHistory, { params: { from, to, limit: 1 } });
    return response.data.attendance ?? [];
  } catch (error) {
    throw toApiError(error);
  }
}

export async function checkInDriver(): Promise<DriverAttendance> {
  try {
    const response = await apiClient.post<AttendanceResponse>(API_ENDPOINTS.driverCheckIn);
    return response.data.attendance;
  } catch (error) {
    throw toApiError(error);
  }
}

export async function checkOutDriver(): Promise<DriverAttendance> {
  try {
    const response = await apiClient.post<AttendanceResponse>(API_ENDPOINTS.driverCheckOut);
    return response.data.attendance;
  } catch (error) {
    throw toApiError(error);
  }
}