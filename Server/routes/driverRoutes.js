import { Router } from 'express';
import {
  assignDriverToUnitManager,
  applyForDriverLeave,
  checkInDriver,
  checkOutDriver,
  createDriverRequest,
  getDriverAttendanceHistory,
  getDriverProfile,
  getUnitManagerProfile,
  getDriverVehicle,
  listDriverLeaves,
  listActiveUnitManagers,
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
driverRoutes.patch('/assignUnitManager/:driverId', authenticate, authorizeRoles('admin', 'project_manager'), assignDriverToUnitManager);
driverRoutes.get('/listUnitManagers', authenticate, authorizeRoles('admin', 'project_manager'), listActiveUnitManagers);
driverRoutes.get('/getUnitManagerProfile/:unitManagerId', authenticate, authorizeRoles('admin', 'project_manager'), getUnitManagerProfile);
driverRoutes.post('/sendDriverLoginOtp', sendDriverLoginOtp);
driverRoutes.post('/verifyDriverOtp', verifyDriverOtp);

driverRoutes.get('/getDriverProfile{/:driverId}', authenticate, authorizeRoles('driver', 'admin', 'project_manager', 'unit_manager'), getDriverProfile);
driverRoutes.patch('/updateDriverProfile', authenticate, authorizeRoles('driver'), uploadDriverFiles, updateDriverProfile);
driverRoutes.get('/getDriverVehicle', authenticate, authorizeRoles('driver'), getDriverVehicle);
driverRoutes.post('/registerDriverVehicle', authenticate, authorizeRoles('driver'), uploadDriverFiles, registerDriverVehicle);

driverRoutes.post('/checkInDriver', authenticate, authorizeRoles('driver'), checkInDriver);
driverRoutes.post('/checkOutDriver', authenticate, authorizeRoles('driver'), checkOutDriver);
driverRoutes.get('/getDriverAttendanceHistory', authenticate, authorizeRoles('driver'), getDriverAttendanceHistory);
driverRoutes.post('/applyForLeave', authenticate, authorizeRoles('driver', 'unit_manager', 'project_manager'), applyForDriverLeave);
driverRoutes.get('/listLeaves', authenticate, authorizeRoles('driver', 'admin', 'project_manager', 'unit_manager'), listDriverLeaves);
driverRoutes.patch('/reviewLeave/:leaveId', authenticate, authorizeRoles('admin', 'project_manager', 'unit_manager'), reviewDriverLeave);
driverRoutes.post('/createDriverRequest', authenticate, authorizeRoles('driver'), uploadRequestAttachment, createDriverRequest,);
driverRoutes.get('/listDriverRequests', authenticate, authorizeRoles('driver', 'admin', 'project_manager', 'unit_manager'), listDriverRequests);
driverRoutes.patch('/reviewDriverRequest/:requestId', authenticate, authorizeRoles('admin', 'project_manager', 'unit_manager'), reviewDriverRequest);

export default driverRoutes;
