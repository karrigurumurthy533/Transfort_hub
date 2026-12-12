import { Router } from 'express';
import {
  getUnitManagerProfile,
  listActiveUnitManagers,
  reviewDriverKyc,
} from '../controllers/adminController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const adminRoutes = Router();

adminRoutes.use(authenticate, authorizeRoles('admin', 'project_manager'));

adminRoutes.patch('/reviewDriverKyc/:driverId', reviewDriverKyc);
adminRoutes.get('/listUnitManagers', authorizeRoles('admin', 'project_manager'), listActiveUnitManagers);
adminRoutes.get('/getUnitManagerProfile/:unitManagerId', authorizeRoles('admin', 'project_manager'), getUnitManagerProfile);

export default adminRoutes;
