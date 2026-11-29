import { Router } from 'express';
import * as userController from '../controllers/userController';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware';

const userRoutes = Router();
userRoutes.post('/signup', userController.signUp);
userRoutes.post('/signin', userController.signIn);
userRoutes.post('/signout', authenticate, authorizeRoles('admin', 'project_manager', 'unit_manager', 'driver'), userController.signOut);

export default userRoutes;