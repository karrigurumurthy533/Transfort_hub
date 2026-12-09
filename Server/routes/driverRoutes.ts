import { Router } from 'express';
import {
  checkInDriver,
  checkOutDriver,
  applyForDriverLeave,
  getDriverAttendanceHistory,
  getDriverDocumentUploadStatus,
  listDriverLeaves,
  registerDriver,
  reviewDriverLeave,
  sendDriverLoginOtp,
  updateDriverProfile,
  verifyDriverOtp,
} from '../controllers/driverController';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware';
import { uploadDriverFiles } from '../utils/upload';

const driverRoutes = Router();
driverRoutes.post('/register', uploadDriverFiles, registerDriver);
driverRoutes.get('/documentUploadStatus', authenticate, authorizeRoles('driver'), getDriverDocumentUploadStatus);
driverRoutes.post('/sendDriverLoginOtp', sendDriverLoginOtp);
driverRoutes.post('/verifyDriverOtp', verifyDriverOtp);
driverRoutes.patch('/updateDriverProfile', authenticate, authorizeRoles('driver'), uploadDriverFiles, updateDriverProfile);
driverRoutes.post('/checkInDriver', authenticate, authorizeRoles('driver'), checkInDriver);
driverRoutes.post('/checkOutDriver', authenticate, authorizeRoles('driver'), checkOutDriver);
driverRoutes.get('/getDriverAttendanceHistory', authenticate, authorizeRoles('driver'), getDriverAttendanceHistory);
driverRoutes.post('/applyForLeave', authenticate, authorizeRoles('driver'), applyForDriverLeave);
driverRoutes.get('/getLeaves', authenticate, authorizeRoles('driver', 'admin', 'project_manager', 'unit_manager'), listDriverLeaves);
driverRoutes.patch('/reviewLeave/:leaveId', authenticate, authorizeRoles('admin', 'project_manager', 'unit_manager'), reviewDriverLeave);
export default driverRoutes;
