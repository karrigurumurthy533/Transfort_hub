import { Router } from 'express';
import { listActiveTracking } from '../controllers/trackingController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const router = Router();
router.get('/active', authenticate, authorizeRoles('admin'), listActiveTracking);
export default router;
