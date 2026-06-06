import { Router, type RequestHandler } from "express";
import { validateBody } from "../middleware/validation.middleware.js";
import { completeProfile, forgotPassword, googleCallback, loginUser, refreshToken, registerUser, resendVericationEmail, resetPassword, verifyEmail, getCurrentUser, enrollSocialSciences, logoutUser } from "../controllers/authController.js";
import { registerSchema, loginSchema, completeProfileSchema, refreshTokenSchema, forgotPasswordSchema, resetPasswordSchema, verifyEmailSchema, enrollSocialSciencesSchema } from '../schema/auth.schema.js'
import { authenticateToken } from "../middleware/auth.middleware.js";
import { authLimitter, passwordLimitter } from "../middleware/rateLimiter.middleware.js";
import { passport } from '../config/passport.js';
const router = Router();

router.post('/register',authLimitter, validateBody(registerSchema), registerUser);
router.post('/register/complete-profile', authenticateToken as RequestHandler, validateBody(completeProfileSchema), completeProfile as RequestHandler)
router.post('/login', authLimitter, validateBody(loginSchema), loginUser);
router.post('/logout', authenticateToken as RequestHandler, logoutUser as RequestHandler);
router.get('/me', authenticateToken as RequestHandler, getCurrentUser as RequestHandler);
router.post('/refresh', validateBody(refreshTokenSchema), refreshToken);
router.post('/forgot-password', passwordLimitter, validateBody(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', passwordLimitter, validateBody(resetPasswordSchema), resetPassword);
router.post('/verify-email', authLimitter, validateBody(verifyEmailSchema), verifyEmail);
router.post('/resend-verification', authenticateToken as RequestHandler, resendVericationEmail as RequestHandler);
router.post('/enroll-social-sciences', authenticateToken as RequestHandler, validateBody(enrollSocialSciencesSchema), enrollSocialSciences as RequestHandler);

router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }));

import { env } from '../env.js';

router.get('/google/callback',
    (req, res, next) => {
        const frontendUrl = env.FRONTEND_URL || 'https://remedy.codes';
        passport.authenticate('google', { 
            session: false, 
            failureRedirect: `${frontendUrl}/auth?error=auth_failed` 
        })(req, res, next);
    },
    googleCallback as RequestHandler
);

export default router;