export const API_ENDPOINTS = {
  driverRegister: "/api/v1/driver/register",
  driverSendLoginOtp: "/api/v1/driver/sendDriverLoginOtp",
  driverVerifyOtp: "/api/v1/driver/verifyDriverOtp",
  driverVehicle: "/api/v1/driver/registerDriverVehicle",
  driverProfile: "/api/v1/driver/getDriverProfile",
  driverOrders: "/api/v1/orders/getDriverOrders",
  driverCheckIn: "/api/v1/driver/checkInDriver",
  driverCheckOut: "/api/v1/driver/checkOutDriver",
  driverAttendanceHistory: "/api/v1/driver/getDriverAttendanceHistory",
  driverUpdateProfile: "/api/v1/driver/updateDriverProfile",
  driverApplyForLeave: "/api/v1/driver/applyForLeave",
  driverListLeaves: "/api/v1/driver/listLeaves",
} as const;
