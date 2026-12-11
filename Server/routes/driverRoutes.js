import { Router } from 'express';
import {
  applyForDriverLeave,
  checkInDriver,
  checkOutDriver,
  createDriverRequest,
  getDriverAttendanceHistory,
  getDriverProfile,
  getDriverVehicle,
  listDriverLeaves,
  listDriverRequests,
  registerDriver,
  registerDriverVehicle,
  reviewDriverLeave,
  reviewDriverRequest,
  sendDriverLoginOtp,
  updateDriverProfile,
  verifyDriverOtp,
} from '../controllers/driverController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { uploadDriverFiles, uploadRequestAttachment } from '../utils/upload.js';

const driverRoutes = Router();

driverRoutes.post('/register', uploadDriverFiles, registerDriver);
driverRoutes.post('/sendDriverLoginOtp', sendDriverLoginOtp);
driverRoutes.post('/verifyDriverOtp', verifyDriverOtp);

driverRoutes.get(
  '/profile',
  authenticate,
  authorizeRoles('driver', 'admin', 'project_manager', 'unit_manager'),
  getDriverProfile,
);
driverRoutes.get(
  '/profile/:driverId',
  authenticate,
  authorizeRoles('driver', 'admin', 'project_manager', 'unit_manager'),
  getDriverProfile,
);
driverRoutes.patch(
  '/updateDriverProfile',
  authenticate,
  authorizeRoles('driver'),
  uploadDriverFiles,
  updateDriverProfile,
);

driverRoutes.get('/vehicle', authenticate, authorizeRoles('driver'), getDriverVehicle);
driverRoutes.post(
  '/vehicle',
  authenticate,
  authorizeRoles('driver'),
  uploadDriverFiles,
  registerDriverVehicle,
);

driverRoutes.post('/checkInDriver', authenticate, authorizeRoles('driver'), checkInDriver);
driverRoutes.post('/checkOutDriver', authenticate, authorizeRoles('driver'), checkOutDriver);
driverRoutes.get(
  '/getDriverAttendanceHistory',
  authenticate,
  authorizeRoles('driver'),
  getDriverAttendanceHistory,
);
driverRoutes.post('/applyForLeave', authenticate, authorizeRoles('driver'), applyForDriverLeave);
driverRoutes.get(
  '/getLeaves',
  authenticate,
  authorizeRoles('driver', 'admin', 'project_manager', 'unit_manager'),
  listDriverLeaves,
);
driverRoutes.patch(
  '/reviewLeave/:leaveId',
  authenticate,
  authorizeRoles('admin', 'project_manager', 'unit_manager'),
  reviewDriverLeave,
);

driverRoutes.post(
  '/requests',
  authenticate,
  authorizeRoles('driver'),
  uploadRequestAttachment,
  createDriverRequest,
);
driverRoutes.get(
  '/requests',
  authenticate,
  authorizeRoles('driver', 'admin', 'project_manager', 'unit_manager'),
  listDriverRequests,
);
driverRoutes.patch(
  '/requests/:requestId',
  authenticate,
  authorizeRoles('admin', 'project_manager', 'unit_manager'),
  reviewDriverRequest,
);

export default driverRoutes;
