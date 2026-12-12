import { axiosInstance } from './axiosInstance';

export async function signInApi(credentials) {
  const response = await axiosInstance.post('/user/signin', credentials);
  const body = response.data;
  const payload = body?.data && typeof body.data === 'object' ? body.data : body ?? {};
  return {
    ...payload,
    access_token: payload.access_token ?? payload.accessToken ?? payload.token ?? payload.auth?.access_token ?? payload.auth?.token,
  };
}

export async function signOutApi(accessToken) {
  await axiosInstance.post('/user/signout', {}, accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {});
}

export async function createProjectManagerApi(payload) {
  const response = await axiosInstance.post('/user/project-managers', payload, { timeout: 30000 });
  return response.data;
}

export async function listServicesApi() {
  const response = await axiosInstance.get('/services');
  return response.data;
}

export async function listDriversApi() {
  const response = await axiosInstance.get('/driver/getDriverProfile');
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function getDriverProfileApi(driverId) {
  const response = await axiosInstance.get(`/driver/getDriverProfile/${encodeURIComponent(driverId)}`);
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function createServiceApi(payload) {
  const response = await axiosInstance.post('/services', payload);
  return response.data;
}
export async function createUnitManagerApi(payload) {
  const response = await axiosInstance.post('/user/unit-managers', payload, { timeout: 30000 });
  return response.data;
}

export async function changePasswordApi(payload) {
  const response = await axiosInstance.post('/user/change-password', payload);
  return response.data;
}

export async function requestPasswordResetApi(email) {
  const response = await axiosInstance.post('/user/password-reset/request', { email });
  return response.data;
}

export async function resetPasswordApi(payload) {
  const response = await axiosInstance.post('/user/password-reset/confirm', payload);
  return response.data;
}



