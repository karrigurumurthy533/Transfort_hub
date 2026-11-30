import { Router } from 'express';
import * as userController from '../controllers/userController';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware';
import { forceProjectManagerRole, forceUnitManagerRole } from '../controllers/userController';

const userRoutes = Router();
userRoutes.post('/signup', userController.signUp);
userRoutes.post('/project-managers', authenticate, authorizeRoles('admin'), forceProjectManagerRole, userController.signUp);
userRoutes.post('/unit-managers', authenticate, authorizeRoles('admin', 'project_manager'), forceUnitManagerRole, userController.signUp);
userRoutes.post('/signin', userController.signIn);
userRoutes.post('/password-reset/request', userController.requestPasswordReset);
userRoutes.post('/password-reset/confirm', userController.resetPassword);
userRoutes.post('/change-password', authenticate, userController.changePassword);
userRoutes.post('/signout', authenticate, authorizeRoles('admin', 'project_manager', 'unit_manager', 'driver'), userController.signOut);

export default userRoutes;
