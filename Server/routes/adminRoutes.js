import { Router } from 'express';
import { reviewDriverDocument, reviewDriverKyc } from '../controllers/adminController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const adminRoutes = Router();

adminRoutes.patch('/reviewDriverDocument/:driverId/:documentId', authenticate, authorizeRoles('admin', 'project_manager'), reviewDriverDocument);
adminRoutes.patch('/reviewDriverKyc/:driverId/kyc', authenticate, authorizeRoles('admin', 'project_manager'), reviewDriverKyc);
adminRoutes.use(authenticate, authorizeRoles('admin'));

export default adminRoutes;
