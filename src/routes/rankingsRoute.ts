import { Router, type RequestHandler } from "express";
import { authenticateToken } from '../middleware/auth.middleware.js';
import { collageRankings, courseRanking, facultyRankings, programeRankings } from "../controllers/rankingsController.js";

const router = Router();

router.get('/college', authenticateToken as RequestHandler, collageRankings as RequestHandler);
router.get('/faculty', authenticateToken as RequestHandler, facultyRankings as RequestHandler);
router.get('/program', authenticateToken as RequestHandler, programeRankings as RequestHandler);
router.get('/courses/:courseId', authenticateToken as RequestHandler, courseRanking as RequestHandler);

export default router;