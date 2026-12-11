import { Router } from 'express';
import adminRoutes from './routes/adminRoutes.js';
import driverRoutes from './routes/driverRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import userRoutes from './routes/userRoutes.js';

const router = Router();

router.use('/user', userRoutes);
router.use('/services', serviceRoutes);
router.use('/driver', driverRoutes);
router.use('/admin', adminRoutes);

export default router;
