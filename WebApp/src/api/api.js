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
  const response = await axiosInstance.post('/user/createProjectManagers', payload, { timeout: 30000 });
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

export async function listVehicleDriversApi() {
  const response = await axiosInstance.get('/admin/listVehicleDrivers');
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function listUnitManagersApi() {
  const response = await axiosInstance.get('/admin/listUnitManagers');
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function listProjectManagersApi() {
  const response = await axiosInstance.get('/admin/listProjectManagers');
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function getProjectManagerProfileApi(projectManagerId) {
  const response = await axiosInstance.get(`/admin/getProjectManagerProfile/${encodeURIComponent(projectManagerId)}`);
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function registerVehicleApi(payload) {
  const response = await axiosInstance.post('/admin/registerVehicle', payload, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  });
  return response.data;
}

export async function listAdminVehiclesApi() {
  const response = await axiosInstance.get('/admin/listVehicles');
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function assignVehicleApi(vehicleId, driverId) {
  const response = await axiosInstance.patch(`/admin/assignVehicle/${encodeURIComponent(vehicleId)}`, { driver_id: driverId });
  return response.data;
}

export async function returnVehicleApi(vehicleId) {
  const response = await axiosInstance.patch(`/admin/returnVehicle/${encodeURIComponent(vehicleId)}`);
  return response.data;
}

export async function getUnitManagerProfileApi(unitManagerId) {
  const response = await axiosInstance.get(`/admin/getUnitManagerProfile/${encodeURIComponent(unitManagerId)}`);
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function assignDriverToUnitManagerApi(driverId, unitManagerId) {
  const response = await axiosInstance.patch(`/driver/assignUnitManager/${encodeURIComponent(driverId)}`, { unit_manager_id: unitManagerId });
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function applyForLeaveApi(payload) {
  const response = await axiosInstance.post('/driver/applyForLeave', payload);
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function listLeavesApi() {
  const response = await axiosInstance.get('/driver/listLeaves');
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function listTeamAttendanceApi(params = {}) {
  const response = await axiosInstance.get('/attendance/list', { params });
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function reviewLeaveApi(leaveId, status, reviewerNote) {
  const response = await axiosInstance.patch(`/driver/reviewLeave/${encodeURIComponent(leaveId)}`, {
    status,
    ...(reviewerNote ? { reviewer_note: reviewerNote } : {}),
  });
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function getDriverProfileApi(driverId) {
  const response = await axiosInstance.get(`/driver/getDriverProfile/${encodeURIComponent(driverId)}`);
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function reviewDriverDocumentApi(driverId, documentId) {
  const response = await axiosInstance.patch(`/admin/reviewDriverDocument/${encodeURIComponent(driverId)}/${encodeURIComponent(documentId)}`, { status: 'APPROVED' });
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function approveDriverKycApi(driverId) {
  const response = await axiosInstance.patch(`/admin/reviewDriverKyc/${encodeURIComponent(driverId)}/kyc`, { status: 'APPROVED' });
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function createServiceApi(payload) {
  const response = await axiosInstance.post('/services', payload);
  return response.data;
}
export async function createUnitManagerApi(payload) {
  const response = await axiosInstance.post('/user/createUnitManagers', payload, { timeout: 30000 });
  return response.data;
}

export async function extractOrderDocumentApi(file) {
  const payload = new FormData();
  payload.append('document', file);
  const response = await axiosInstance.post('/orders/extractOrderDocument', payload, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  });
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function approveOrderImportApi(importId, orders, assignedDriverId) {
  const response = await axiosInstance.post(`/orders/approveOrderImport/${encodeURIComponent(importId)}`, {
    orders,
    assigned_driver_id: assignedDriverId,
  }, { timeout: 30000 });
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function createManualOrderApi(payload) {
  const response = await axiosInstance.post('/orders/createManualOrder', payload, { timeout: 30000 });
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function getAllOrdersApi({ page = 1, limit = 20, search = '', status = '' } = {}) {
  const response = await axiosInstance.get('/orders/getAllOrders', {
    params: { page, limit, ...(search.trim() ? { search: search.trim() } : {}), ...(status ? { status } : {}) },
    timeout: 30000,
  });
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function getOrderDetailsApi(orderId) {
  const response = await axiosInstance.get(`/orders/getOrder/${encodeURIComponent(orderId)}`, { timeout: 30000 });
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function getOrderOperationsReportApi({ from, to }) {
  const response = await axiosInstance.get('/reports/orders', { params: { from, to }, timeout: 30000 });
  const body = response.data;
  return body?.data && typeof body.data === 'object' ? body.data : body;
}

export async function changePasswordApi(payload) {
  const response = await axiosInstance.post('/user/changePassword', payload);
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



