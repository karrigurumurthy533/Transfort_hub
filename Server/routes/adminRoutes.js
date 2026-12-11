import { Router } from 'express';
import { getDrivers, reviewDriverKyc } from '../controllers/adminController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const adminRoutes = Router();

adminRoutes.use(authenticate, authorizeRoles('admin'));

adminRoutes.get('/drivers', getDrivers);
adminRoutes.get('/drivers/:driverId', getDrivers);
adminRoutes.patch('/reviewDriverKyc/:driverId/kyc', reviewDriverKyc);

export default adminRoutes;
