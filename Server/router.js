import { Router } from 'express';
import adminRoutes from './routes/adminRoutes.js';
import driverRoutes from './routes/driverRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import userRoutes from './routes/userRoutes.js';
import orderRoutes from './routes/orderRoutes.js';

const router = Router();

router.use('/user', userRoutes);
router.use('/services', serviceRoutes);
router.use('/driver', driverRoutes);
router.use('/admin', adminRoutes);
router.use('/orders', orderRoutes);

export default router;
