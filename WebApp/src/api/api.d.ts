export interface SignInCredentials {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  user_code: string;
  full_name: string;
  email: string;
  role: 'admin' | 'project_manager' | 'unit_manager' | 'driver';
  [key: string]: unknown;
}

export interface SignInResponse {
  message: string;
  token_type: 'Bearer';
  access_token: string;
  expires_at: string;
  is_first_login?: boolean;
  user: AuthUser;
}

export interface ProjectManagerPayload {
  full_name: string;
  email: string;
  gender?: string;
  mobile_number?: string;
  full_address?: string;
  document_proofs?: Array<{
    document_type: 'aadhaar' | 'pan' | 'other';
    file_name: string;
    mime_type: string;
    data_url: string;
  }>;

}

export interface UnitManagerPayload extends ProjectManagerPayload {
  role: 'unit_manager';
  document_proofs?: Array<{
    document_type: 'aadhaar' | 'pan' | 'other';
    file_name: string;
    mime_type: string;
    data_url: string;
  }>;
}


export interface ServicePayload {
  service_name: string;
  location: string;
  status: 'Active' | 'Inactive';
  city: string;
  state: string;
  country: string;
  pincode: string;
}

export interface ServiceRecord extends ServicePayload {
  service_code: string;
}
export interface DriverListRecord {
  id: string;
  user_code: string;
  full_name: string;
  email: string;
  gender: string | null;
  mobile_number: string | null;
  kyc_status: string;
  status: string;
  has_assigned_vehicle?: boolean;
  joined_at: string;
  assigned_unit_manager_id?: string | null;
  assigned_unit_manager_name?: string | null;
  assigned_unit_id?: string | null;
}
export interface TeamAttendanceRecord {
  id: string;
  attendance_date: string;
  check_in_at: string;
  check_out_at: string | null;
  duration_seconds: number | null;
  driver: { id: string; full_name: string; user_code: string; unit_manager_name: string | null; unit_manager_code: string | null } | null;
}
export function listTeamAttendanceApi(params?: { from?: string; to?: string; page?: number; limit?: number }): Promise<{ attendance: TeamAttendanceRecord[]; total: number; page: number; limit: number }>;
export interface ExtractedOrderRecord {
  _id?: string;
  external_order_id: string;
  unit_id: string;
  recipient_name: string;
  recipient_phone: string;
  pickup_location: string;
  drop_location: string;
  pickup_latitude?: number | null;
  pickup_longitude?: number | null;
  drop_latitude?: number | null;
  drop_longitude?: number | null;
  pickup_pincode?: string | null;
  drop_pincode?: string | null;
  items: Array<{ item_code?: string | null; item_name?: string | null; quantity?: number | null }>;
  scheduled_window?: string;
  assigned_driver_id: string | null;
}
export interface ExtractOrderDocumentResponse {
  message: string;
  import: {
    id: string;
    source_file_name: string;
    status: string;
    extraction_warnings: string[];
    orders: ExtractedOrderRecord[];
  };
}
export interface ApiOrderRecord {
  _id: string;
  import_id: string;
  external_order_id: string;
  unit_id: string;
  recipient_name: string;
  recipient_phone: string;
  pickup_location: string;
  drop_location: string;
  pickup_latitude?: number | null;
  pickup_longitude?: number | null;
  drop_latitude?: number | null;
  drop_longitude?: number | null;
  pickup_pincode?: string | null;
  drop_pincode?: string | null;
  assigned_driver_id: string | null;
  assigned_driver?: { id: string; full_name: string; user_code: string; mobile_number: string; status: string; kyc_status: string } | null;
  driver_name?: string | null;
  driver_phone?: string | null;
  items: Array<{ item_code?: string | null; item_name?: string | null; quantity?: number | null }>;
  scheduled_window: string;
  status: string;
  source_file_name?: string;
  uploaded_by_name?: string;
  approved_at?: string;
}
export function getAllOrdersApi(params?: { page?: number; limit?: number; search?: string; status?: string }): Promise<{ page: number; limit: number; total: number; count: number; orders: ApiOrderRecord[] }>;
export interface OrderDetailsResponse {
  order: { id: string; import_id: string; external_order_id: string; unit_id: string; items: ApiOrderRecord['items']; pickup_location: string; drop_location: string; pickup_latitude?: number | null; pickup_longitude?: number | null; pickup_pincode?: string | null; drop_latitude?: number | null; drop_longitude?: number | null; drop_pincode?: string | null; tracking_status?: string; scheduled_window: string; status: string; source_file_name: string; approved_at?: string };
  tracking?: { status: string; location: { latitude: number; longitude: number; heading?: number | null; recorded_at: string } | null; path: Array<{ latitude: number; longitude: number; recorded_at: string }> };
  customer: { full_name: string; mobile_number: string };
  driver: { id: string; user_code: string; full_name: string; email: string; mobile_number: string; gender: string; joined_at: string; status: string; kyc_status: string; profile_photo_url: string | null } | null;
  vehicle: { id: string; vehicle_number: string; vehicle_type: string | null; rc_document_url: string; status: string } | null;
}
export function getOrderDetailsApi(orderId: string): Promise<OrderDetailsResponse>;
export interface OrderOperationsReportOrder {
  id: string;
  import_id: string;
  external_order_id: string;
  unit_id: string;
  recipient_name: string;
  recipient_phone: string;
  pickup_location: string;
  drop_location: string;
  scheduled_window: string;
  import_date: string;
  import_status: string;
  order_status: string;
  source_file_name: string;
  assigned_driver_id: string | null;
  assigned_driver_name: string | null;
  assigned_driver_code: string | null;
  assigned_driver_phone: string | null;
  assignment_status: string;
  pickup_proof_uploaded: boolean;
  destination_photo_uploaded: boolean;
  dispatch_status: string;
}
export interface OrderOperationsReportResponse {
  date_filter: { from: string; to: string; field: string };
  summary: {
    total_orders: number; total_imports: number; assigned_orders: number; assigned_driver_count: number;
    pending_approval_orders: number; pending_assignment_orders: number; pending_pickup_orders: number;
    in_transit_orders: number; delivered_orders: number; dispatched_orders: number;
  };
  drivers: Array<{ driver_id: string; driver_name: string; driver_code: string | null; driver_phone: string | null; assigned_orders: number; pending_pickup: number; in_transit: number; delivered: number }>;
  orders: OrderOperationsReportOrder[];
  dispatch_metric_note: string;
}
export function getOrderOperationsReportApi(params: { from: string; to: string }): Promise<OrderOperationsReportResponse>;
export interface UnitManagerRecord { id: string; full_name: string; user_code: string; email?: string; status?: string; joined_at?: string; }
export interface UnitManagerProfileResponse {
  unit_manager: UnitManagerRecord & { gender?: string | null; mobile_number?: string | null; full_address?: string | null; created_at?: string; updated_at?: string };
  drivers: DriverListRecord[];
  driver_count: number;
}
export interface ProjectManagerProfileResponse {
  project_manager: UnitManagerRecord & { gender?: string | null; mobile_number?: string | null; full_address?: string | null; created_at?: string; updated_at?: string };
  unit_managers: UnitManagerRecord[];
  unit_manager_count: number;
}
export function listUnitManagersApi(): Promise<{ unit_managers: UnitManagerRecord[] }>;
export function listProjectManagersApi(): Promise<{ project_managers: UnitManagerRecord[] }>;
export interface AdminVehicleRecord {
  id: string;
  vehicle_number: string;
  vehicle_model: string | null;
  vehicle_type: string | null;
  rc_document_url: string;
  rc_file_name: string | null;
  rc_mime_type: string | null;
  status: string;
  driver: { id: string; full_name: string; user_code: string; kyc_status: string } | null;
  created_at: string;
}
export function registerVehicleApi(payload: FormData): Promise<{ message: string; vehicle: AdminVehicleRecord }>;
export function listAdminVehiclesApi(): Promise<{ vehicles: AdminVehicleRecord[] }>;
export function assignVehicleApi(vehicleId: string, driverId: string): Promise<{ message: string; vehicle: AdminVehicleRecord }>;
export function returnVehicleApi(vehicleId: string): Promise<{ message: string; vehicle_id: string; driver_id: string }>;
export function getUnitManagerProfileApi(unitManagerId: string): Promise<UnitManagerProfileResponse>;
export function getProjectManagerProfileApi(projectManagerId: string): Promise<ProjectManagerProfileResponse>;
export function assignDriverToUnitManagerApi(driverId: string, unitManagerId: string): Promise<{ message: string; assigned_unit_manager?: { id: string; full_name: string; user_code: string } }>;
export interface ApplyLeavePayload {
  start_date: string;
  end_date: string;
  reason: string;
  leave_type: 'Annual' | 'Sick' | 'Personal' | 'Other';
}
export interface AppliedLeaveResponse {
  message: string;
  leave: {
    id: string;
    start_date: string;
    end_date: string;
    leave_type: string;
    reason: string;
    status: string;
  };
}
export interface LeaveRecord {
  id: string;
  applicant_id: string;
  applicant_role: 'driver' | 'unit_manager' | 'project_manager';
  applicant_name: string | null;
  driver_name?: string;
  driver_code?: string;
  start_date: string;
  end_date: string;
  leave_type: 'Annual' | 'Sick' | 'Personal' | 'Other';
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  current_reviewer_role: string | null;
  reviewer_note?: string | null;
  created_at: string;
}
export function listLeavesApi(): Promise<{ leaves: LeaveRecord[] }>;
export function reviewLeaveApi(leaveId: string, status: 'approved' | 'rejected', reviewerNote?: string): Promise<{ message: string; leave: LeaveRecord }>;
export interface DriverProfileDocument {
  id: string;
  document_type: string;
  file_name: string | null;
  mime_type: string | null;
  url: string | null;
  verification_status: string;
  rejection_reason: string | null;
}
export function reviewDriverDocumentApi(driverId: string, documentId: string): Promise<{ message: string; document: { id: string; document_type: string; verification_status: string; rejection_reason: string | null; verified_at: string } }>;
export function approveDriverKycApi(driverId: string): Promise<{ message: string; driver: { id: string; kyc_status: string; kyc_remarks: string | null; kyc_reviewed_at: string } }>;
export interface DriverProfileResponse {
  user: DriverListRecord & {
    full_address: string | null;
    date_of_birth: string | null;
    profile_photo_url: string | null;
    registration_step: string;
    kyc_remarks: string | null;
  };
  bank_details: {
    account_holder_name: string | null;
    account_number: string | null;
    ifsc_code: string | null;
    bank_name: string | null;
    branch_name: string | null;
    upi_id?: string | null;
  } | null;
  documents_by_type: Record<string, DriverProfileDocument | undefined>;
  vehicle: {
    vehicle_number: string;
    vehicle_type: string | null;
    rc_document_url: string | null;
    rc_file_name: string | null;
    rc_mime_type: string | null;
    status: string;
  } | null;
}
export interface CreatedUserResponse {
  message: string;
  user: AuthUser;
}

export function signInApi(credentials: SignInCredentials): Promise<SignInResponse>;
export function signOutApi(accessToken?: string | null): Promise<void>;
export function createProjectManagerApi(payload: ProjectManagerPayload): Promise<CreatedUserResponse>;
export function createUnitManagerApi(payload: UnitManagerPayload): Promise<CreatedUserResponse>;
export function createServiceApi(payload: ServicePayload): Promise<{ service: ServiceRecord }>;
export function listServicesApi(): Promise<{ services: ServiceRecord[] }>;
export function listDriversApi(): Promise<{ drivers: DriverListRecord[] }>;
export function listVehicleDriversApi(): Promise<{ drivers: DriverListRecord[] }>;
export function extractOrderDocumentApi(file: File): Promise<ExtractOrderDocumentResponse>;
export function approveOrderImportApi(importId: string, orders: ExtractedOrderRecord[], assignedDriverId: string): Promise<{ message: string; import: ExtractOrderDocumentResponse['import'] }>;
export function createManualOrderApi(payload: {
  external_order_id: string;
  unit_id: string;
  recipient_name: string;
  recipient_phone: string;
  order_type: string;
  details: string;
  pickup_location: string;
  pickup_latitude: number;
  pickup_longitude: number;
  pickup_pincode: string;
  drop_location: string;
  drop_latitude: number;
  drop_longitude: number;
  drop_pincode: string;
  assigned_driver_id?: string;
  scheduled_window?: string;
}): Promise<{ message: string; order: { _id: string; external_order_id: string } }>;
export function applyForLeaveApi(payload: ApplyLeavePayload): Promise<AppliedLeaveResponse>;
export function getDriverProfileApi(driverId: string): Promise<DriverProfileResponse>;
export function changePasswordApi(payload: { current_password: string; new_password: string }): Promise<{ message: string }>;
export function requestPasswordResetApi(email: string): Promise<{ message: string }>;
export function resetPasswordApi(payload: { token: string; new_password: string }): Promise<{ message: string }>;



