import { Router } from 'express';
import { listSystemLogs } from '../controllers/systemLogController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const systemLogRoutes = Router();
systemLogRoutes.get('/', authenticate, authorizeRoles('admin'), listSystemLogs);
export default systemLogRoutes;
