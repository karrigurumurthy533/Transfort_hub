import { Router } from 'express';
import userRoutes from './routes/userRoutes';
import serviceRoutes from './routes/serviceRoutes';
import driverRoutes from './routes/driverRoutes';

const router = Router();
router.use('/user', userRoutes);
router.use('/services', serviceRoutes);
router.use('/driver', driverRoutes);

export default router;
