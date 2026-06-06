import { Router, type RequestHandler } from "express";
import { authenticateToken } from '../middleware/auth.middleware.js';
import { editProfile, changePassword, deleteAccount } from "../controllers/settingsController.js";

const router = Router();

router.patch('/edit-profile', authenticateToken as RequestHandler, editProfile as RequestHandler);
router.patch('/change-password', authenticateToken as RequestHandler, changePassword as RequestHandler);
router.delete('/delete-account', authenticateToken as RequestHandler, deleteAccount as RequestHandler);

export default router;
