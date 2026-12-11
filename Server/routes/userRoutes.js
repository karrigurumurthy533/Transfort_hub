import { Router } from 'express';
import {
  changePassword,
  forceProjectManagerRole,
  forceUnitManagerRole,
  requestPasswordReset,
  resetPassword,
  signIn,
  signOut,
  signUp,
} from '../controllers/userController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';

const userRoutes = Router();

userRoutes.post('/signup', signUp);
userRoutes.post(
  '/project-managers',
  authenticate,
  authorizeRoles('admin'),
  forceProjectManagerRole,
  signUp,
);
userRoutes.post(
  '/unit-managers',
  authenticate,
  authorizeRoles('admin', 'project_manager'),
  forceUnitManagerRole,
  signUp,
);
userRoutes.post('/signin', signIn);
userRoutes.post('/password-reset/request', requestPasswordReset);
userRoutes.post('/password-reset/confirm', resetPassword);
userRoutes.post('/change-password', authenticate, changePassword);
userRoutes.post('/signout', signOut);

export default userRoutes;
