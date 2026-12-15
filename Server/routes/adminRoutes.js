import { Router } from 'express';
import {
  getUnitManagerProfile,
  getProjectManagerProfile,
  assignVehicleToDriver,
  returnVehicleFromDriver,
  listProjectManagers,
  listActiveUnitManagers,
  listVehicles,
  listDriversForVehicleAssignment,
  registerVehicle,
  reviewDriverDocument,
  reviewDriverKyc,
} from '../controllers/adminController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { uploadVehicleRegistrationFile } from '../utils/upload.js';

const adminRoutes = Router();

adminRoutes.use(authenticate, authorizeRoles('admin', 'project_manager'));

adminRoutes.patch('/reviewDriverDocument/:driverId/:documentId', reviewDriverDocument);
adminRoutes.patch('/reviewDriverKyc/:driverId/kyc', reviewDriverKyc);
adminRoutes.patch('/reviewDriverKyc/:driverId', reviewDriverKyc);
adminRoutes.get('/listUnitManagers', listActiveUnitManagers);
adminRoutes.get('/listProjectManagers', authorizeRoles('admin'), listProjectManagers);
adminRoutes.get('/getProjectManagerProfile/:projectManagerId', authorizeRoles('admin'), getProjectManagerProfile);
adminRoutes.get('/getUnitManagerProfile/:unitManagerId', getUnitManagerProfile);
adminRoutes.get('/listVehicles', authorizeRoles('admin'), listVehicles);
adminRoutes.get('/listVehicleDrivers', authorizeRoles('admin'), listDriversForVehicleAssignment);
adminRoutes.post('/registerVehicle', authorizeRoles('admin'), uploadVehicleRegistrationFile, registerVehicle);
adminRoutes.patch('/assignVehicle/:vehicleId', authorizeRoles('admin'), assignVehicleToDriver);
adminRoutes.patch('/returnVehicle/:vehicleId', authorizeRoles('admin'), returnVehicleFromDriver);

export default adminRoutes;
