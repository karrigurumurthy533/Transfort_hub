import { Router } from 'express';
import { getDashboard } from '../controllers/reportController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const dashboardRoutes = Router();
dashboardRoutes.get('/', authenticate, authorizeRoles('admin', 'project_manager', 'unit_manager', 'driver'), getDashboard);

export default dashboardRoutes;
