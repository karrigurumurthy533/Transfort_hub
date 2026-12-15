import { toApiError } from '@/core/api/api-error';
import { apiClient } from '@/core/api/api-client';
import { API_ENDPOINTS } from '@/core/api/endpoints';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export type AttendancePhoto = { uri: string; name: string };

export type DriverAttendance = {
  id: string;
  attendance_date: string;
  check_in_at: string;
  punctuality_status: 'on_time' | 'late';
  hours_late: number;
  minutes_late: number;
  check_out_at: string | null;
  duration_seconds: number | null;
  office_pickup_photo_url: string | null;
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

export async function checkInDriver(photo: AttendancePhoto): Promise<DriverAttendance> {
  try {
    const image = await ImageManipulator.manipulate(photo.uri)
      .resize({ width: 1600 })
      .renderAsync();
    const compressedPhoto = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.78 });
    const form = new FormData();
    form.append('office_pickup_photo', {
      uri: compressedPhoto.uri,
      name: photo.name.replace(/\.[^.]+$/, '.jpg'),
      type: 'image/jpeg',
    } as unknown as Blob);
    const response = await apiClient.post<AttendanceResponse>(API_ENDPOINTS.driverCheckIn, form, {
      timeout: 60_000,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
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
