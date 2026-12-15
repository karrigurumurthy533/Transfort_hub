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
import { uploadUnitManagerFiles } from '../utils/upload.js';

const userRoutes = Router();

userRoutes.post('/signup', signUp);
userRoutes.post('/createProjectManagers', authenticate, authorizeRoles('admin'), uploadUnitManagerFiles, forceProjectManagerRole, signUp);
userRoutes.post('/createUnitManagers', authenticate, authorizeRoles('admin', 'project_manager'), uploadUnitManagerFiles, forceUnitManagerRole, signUp);
userRoutes.post('/signin', signIn);
userRoutes.post('/password-reset/request', requestPasswordReset);
userRoutes.post('/password-reset/confirm', resetPassword);
userRoutes.post('/changePassword', authenticate, changePassword);
userRoutes.post('/signout', signOut);

export default userRoutes;
