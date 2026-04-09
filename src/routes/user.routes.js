import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.js';
import { uploadLogo as multerUpload } from '../middleware/upload.js';
import {
  registerSchema,
  verifyEmailSchema,
  loginSchema,
  personalDataSchema,
  companySchema,
  refreshTokenSchema,
  changePasswordSchema,
  inviteSchema,
} from '../validators/user.validator.js';
import {
  register,
  verifyEmail,
  login,
  updatePersonalData,
  updateCompany,
  uploadLogo,
  getProfile,
  refreshToken,
  logout,
  deleteUser,
  changePassword,
  inviteUser,
} from '../controllers/user.controller.js';

const router = Router();

// Auth
router.post('/register', validate(registerSchema), register);
router.put('/validation', authenticate, validate(verifyEmailSchema), verifyEmail);
router.post('/login', validate(loginSchema), login);

// Onboarding
router.put('/register', authenticate, validate(personalDataSchema), updatePersonalData);
router.patch('/company', authenticate, validate(companySchema), updateCompany);

// Logo
router.patch('/logo', authenticate, multerUpload, uploadLogo);

// Profile
router.get('/', authenticate, getProfile);

// Session
router.post('/refresh', validate(refreshTokenSchema), refreshToken);
router.post('/logout', authenticate, logout);

// Account management
router.delete('/', authenticate, deleteUser);

// Bonus
router.put('/password', authenticate, validate(changePasswordSchema), changePassword);
router.post('/invite', authenticate, authorize('admin'), validate(inviteSchema), inviteUser);

export default router;
