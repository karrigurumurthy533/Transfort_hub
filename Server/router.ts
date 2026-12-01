import { Router } from 'express';
import userRoutes from './routes/userRoutes';
import serviceRoutes from './routes/serviceRoutes';

const router = Router();
router.use('/user', userRoutes);
router.use('/services', serviceRoutes);

export default router;
