import { Router, type RequestHandler } from 'express';
import { stats, streak } from '../controllers/dashboardController.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/streak', authenticateToken as RequestHandler, streak as RequestHandler);
router.get('/stats', authenticateToken as RequestHandler, stats as RequestHandler);

export default router;