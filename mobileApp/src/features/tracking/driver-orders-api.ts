import { toApiError } from '@/core/api/api-error';
import { apiClient } from '@/core/api/api-client';
import { API_ENDPOINTS } from '@/core/api/endpoints';

export type AssignedDriverOrder = {
  _id: string;
  order_id: string;
  external_order_id: string;
  unit_id: string;
  pickup_location: string;
  drop_location: string;
  pickup_latitude?: number | null;
  pickup_longitude?: number | null;
  drop_latitude?: number | null;
  drop_longitude?: number | null;
  recipient_name: string;
  recipient_phone: string;
  items?: Array<{ item_code?: string | null; item_name?: string | null; quantity?: number | null }>;
  status: string;
  scheduled_window?: string;
  tracking_status: 'NOT_STARTED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  approved_at?: string;
  tracking_started_at?: string | null;
  tracking_stopped_at?: string | null;
};

export async function listAssignedDriverOrders(): Promise<AssignedDriverOrder[]> {
  try {
    const response = await apiClient.get<{ orders: AssignedDriverOrder[] }>(API_ENDPOINTS.driverOrders);
    return response.data.orders ?? [];
  } catch (error) {
    throw toApiError(error);
  }
}
