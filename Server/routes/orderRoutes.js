import { Router } from 'express';
import { createOrder, getOrder, listOrders, updateOrder, updateOrderStatus } from '../controllers/orderController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const orderRoutes = Router();
orderRoutes.use(authenticate);

orderRoutes.get('/', authorizeRoles('driver', 'admin', 'project_manager', 'unit_manager'), listOrders);
orderRoutes.post('/', authorizeRoles('admin', 'project_manager', 'unit_manager'), createOrder);
orderRoutes.get('/:orderId', authorizeRoles('driver', 'admin', 'project_manager', 'unit_manager'), getOrder);
orderRoutes.patch('/:orderId', authorizeRoles('admin', 'project_manager', 'unit_manager'), updateOrder);
orderRoutes.patch('/:orderId/status', authorizeRoles('driver', 'admin', 'project_manager', 'unit_manager'), updateOrderStatus);

export default orderRoutes;
