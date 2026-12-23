import { Router } from 'express';
import { listTeamAttendance } from '../controllers/driverController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const attendanceRoutes = Router();
attendanceRoutes.use(authenticate, authorizeRoles('admin', 'project_manager', 'unit_manager'));
attendanceRoutes.get('/list', listTeamAttendance);

export default attendanceRoutes;
