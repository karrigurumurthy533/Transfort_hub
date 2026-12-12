import { Router } from 'express';
import { reviewDriverKyc } from '../controllers/adminController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const adminRoutes = Router();

adminRoutes.use(authenticate, authorizeRoles('admin'));

adminRoutes.patch('/reviewDriverKyc/:driverId/kyc', reviewDriverKyc);

export default adminRoutes;
