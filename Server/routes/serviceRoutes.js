import { Router } from 'express';
import { createService, listServices } from '../controllers/serviceController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const serviceRoutes = Router();

serviceRoutes.get('/', authenticate, authorizeRoles('admin'), listServices);
serviceRoutes.post('/', authenticate, authorizeRoles('admin'), createService);

export default serviceRoutes;
