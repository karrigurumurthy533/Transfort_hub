import { Router } from 'express';
import { reviewDriverKyc } from '../controllers/adminController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const adminRoutes = Router();

adminRoutes.use(authenticate, authorizeRoles('admin', 'project_manager'));

adminRoutes.patch('/reviewDriverKyc/:driverId', reviewDriverKyc);

export default adminRoutes;
