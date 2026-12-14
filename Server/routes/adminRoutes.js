import { Router } from 'express';
import {
  getUnitManagerProfile,
  listProjectManagers,
  listActiveUnitManagers,
  reviewDriverDocument,
  reviewDriverKyc,
} from '../controllers/adminController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const adminRoutes = Router();

adminRoutes.use(authenticate, authorizeRoles('admin', 'project_manager'));

adminRoutes.patch('/reviewDriverDocument/:driverId/:documentId', reviewDriverDocument);
adminRoutes.patch('/reviewDriverKyc/:driverId/kyc', reviewDriverKyc);
adminRoutes.patch('/reviewDriverKyc/:driverId', reviewDriverKyc);
adminRoutes.get('/listUnitManagers', listActiveUnitManagers);
adminRoutes.get('/listProjectManagers', authorizeRoles('admin'), listProjectManagers);
adminRoutes.get('/getUnitManagerProfile/:unitManagerId', getUnitManagerProfile);

export default adminRoutes;
