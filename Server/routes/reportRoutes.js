import { Router } from 'express';
import { getOrderOperationsReport, getOverviewReport } from '../controllers/reportController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const reportRoutes = Router();
reportRoutes.use(authenticate, authorizeRoles('admin', 'project_manager', 'unit_manager'));
reportRoutes.get('/orders', getOrderOperationsReport);
reportRoutes.get('/overview', getOverviewReport);

export default reportRoutes;
