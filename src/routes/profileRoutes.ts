import { Router, type RequestHandler } from "express";
import { authenticateToken } from '../middleware/auth.middleware.js';
import { studyActivity, courseProgress, weakPointPractice, getRecentQuizzes } from "../controllers/profileController.js";

const router = Router();

router.get('/study-activity/:courseId', authenticateToken as RequestHandler, studyActivity as RequestHandler);
router.get('/course-progress/:courseId', authenticateToken as RequestHandler, courseProgress as RequestHandler);
router.get('/weak-point-practice/:courseId', authenticateToken as RequestHandler, weakPointPractice as RequestHandler);
router.get('/recent-quizzes', authenticateToken as RequestHandler, getRecentQuizzes as RequestHandler);

export default router;
