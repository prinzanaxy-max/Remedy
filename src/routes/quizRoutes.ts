import { Router, type RequestHandler } from "express";
import { authenticateToken } from '../middleware/auth.middleware.js';
import { startQuiz, completeQuizResults, retryQuizResults } from "../controllers/quizController.js";
const router = Router();

router.post('/start-quiz/:courseId', authenticateToken as RequestHandler, startQuiz as RequestHandler);
router.post('/complete-quiz-results', authenticateToken as RequestHandler, completeQuizResults as RequestHandler);
router.post('/retry-quiz-results', authenticateToken as RequestHandler, retryQuizResults as RequestHandler);

export default router;