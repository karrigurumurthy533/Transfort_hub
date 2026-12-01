import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware';
import { createService, listServices } from '../controllers/serviceController';

const serviceRoutes = Router();
serviceRoutes.get('/', authenticate, authorizeRoles('admin'), listServices);
serviceRoutes.post('/', authenticate, authorizeRoles('admin'), createService);

export default serviceRoutes;
