import { Router, type RequestHandler } from 'express';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { createPushSubscription, deleteReminder, setReminder, editReminder, getReminders } from '../controllers/notificationsController.js';

const router = Router();

router.post('/push-subscription', authenticateToken as RequestHandler, createPushSubscription as RequestHandler);
router.get('/reminders', authenticateToken as RequestHandler, getReminders as RequestHandler);
router.post('/create-reminder', authenticateToken as RequestHandler, setReminder as RequestHandler);
router.patch('/edit-reminder', authenticateToken as RequestHandler, editReminder as RequestHandler);
router.delete('/delete-reminder', authenticateToken as RequestHandler, deleteReminder as RequestHandler);

export default router;