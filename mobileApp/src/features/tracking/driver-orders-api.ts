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
  items?: { item_code?: string | null; item_name?: string | null; quantity?: number | null }[];
  status: string;
  driver_response_status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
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

export async function respondToAssignedDriverOrder(orderId: string, response: 'ACCEPTED' | 'REJECTED'): Promise<void> {
  try {
    await apiClient.post(`${API_ENDPOINTS.driverOrderResponses}/${encodeURIComponent(orderId)}/driverResponse`, { response });
  } catch (error) {
    throw toApiError(error);
  }
}

export type PickupPhotoFile = { uri: string; name: string };

export async function uploadAssignedOrderPickupPhotos(orderId: string, photos: PickupPhotoFile[]): Promise<void> {
  if (!photos.length) throw new Error('Add at least one pickup photo');
  const form = new FormData();
  photos.forEach((photo, index) => {
    form.append('pickup_photos', {
      uri: photo.uri,
      name: photo.name || `pickup-${index + 1}.jpg`,
      type: 'image/jpeg',
    } as unknown as Blob);
  });
  try {
    await apiClient.post(`${API_ENDPOINTS.driverOrderPhotos}/${encodeURIComponent(orderId)}/pickupPhotos`, form, {
      timeout: 60_000,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  } catch (error) {
    throw toApiError(error);
  }
}

export async function uploadAssignedOrderDestinationPhotos(orderId: string, photos: PickupPhotoFile[]): Promise<void> {
  if (!photos.length) throw new Error('Add at least one destination photo');
  const form = new FormData();
  photos.forEach((photo, index) => {
    form.append('destination_photos', {
      uri: photo.uri,
      name: photo.name || `destination-${index + 1}.jpg`,
      type: 'image/jpeg',
    } as unknown as Blob);
  });
  try {
    await apiClient.post(`${API_ENDPOINTS.driverOrderPhotos}/${encodeURIComponent(orderId)}/destinationPhotos`, form, {
      timeout: 60_000,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  } catch (error) {
    throw toApiError(error);
  }
}

export async function completeAssignedDriverOrder(orderId: string): Promise<void> {
  try {
    await apiClient.post(`${API_ENDPOINTS.driverOrderPhotos}/${encodeURIComponent(orderId)}/completeDelivery`);
  } catch (error) {
    throw toApiError(error);
  }
}
