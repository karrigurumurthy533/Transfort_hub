import { Router } from 'express';
import adminRoutes from './routes/adminRoutes.js';
import driverRoutes from './routes/driverRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import userRoutes from './routes/userRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import trackingRoutes from './routes/trackingRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import payoutRoutes from './routes/payoutRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import systemLogRoutes from './routes/systemLogRoutes.js';

const router = Router();

router.use('/user', userRoutes);
router.use('/services', serviceRoutes);
router.use('/driver', driverRoutes);
router.use('/admin', adminRoutes);
router.use('/orders', orderRoutes);
router.use('/tracking', trackingRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/reports', reportRoutes);
router.use('/payouts', payoutRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/system-logs', systemLogRoutes);

export default router;
