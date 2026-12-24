import { Router } from 'express';
import { AuthController } from '../../controllers/auth.controller';
import { authenticateToken } from '../../middlewares/auth.middleware';
import { authRateLimiter } from '../../middlewares/rate-limiter.middleware';

const router = Router();

router.get('/providers', AuthController.providers);
router.post('/register', authRateLimiter, AuthController.register);
router.post('/login', authRateLimiter, AuthController.login);
router.post('/forgot-password', authRateLimiter, AuthController.forgotPassword);
router.post('/reset-password', authRateLimiter, AuthController.resetPassword);
router.post('/google', authRateLimiter, AuthController.googleCredentialLogin);
router.get('/google', authRateLimiter, AuthController.googleAuthStart);
router.get('/google/callback', authRateLimiter, AuthController.googleAuthCallback);
router.post('/logout', authRateLimiter, AuthController.logout);
router.get('/me', authenticateToken, AuthController.me);

export default router;

