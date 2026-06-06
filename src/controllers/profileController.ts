import type { Response } from "express";
import { prisma } from "../config/prisma.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { wideLogger } from "../utils/wideLogger.js";
import { catchAsync } from "../utils/catchAsync.js";
import { AppError } from "../utils/AppError.js";
import { cacheKeys, CacheService } from "../utils/cache.js";
import dayjs from 'dayjs';

export const studyActivity = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const { courseId } = req.params as { courseId: string };
    const userId = req.user?.id;

    if(!userId) {
        wideLogger.addCtx('action', 'study_activity_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    if (!courseId) {
        throw new AppError('Course Id not defined!', 400, 'UNDEFINED_VARIABLES');
    };

    const cachKey = cacheKeys.studyActivity(userId);
    const cached = await CacheService.get(cachKey);

    if(cached) {
        return res.status(200).json(cached);
    };

    const thirtyDaysAgo = dayjs.utc().subtract(30, 'day').startOf('day').toDate();

    const activity = await prisma.studyActivity.findMany({
        where: {
            userId,
            date: { gte: thirtyDaysAgo }
        },
        orderBy: { date: 'asc' },
        select: {
            date: true,
            quizCount: true
        }
    }); 

    const result = {
        status: "success",
        ...activity
    };

    await CacheService.set(cachKey, result, 21600); // 6 hours
    return res.status(200).json(result);
});

// Course progress
export const courseProgress = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const { courseId } = req.params as { courseId: string };
    const userId = req.user?.id;

    if(!userId) {
        wideLogger.addCtx('action', 'course_progress_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    if (!courseId) {
        throw new AppError('Course Id not defined!', 400, 'UNDEFINED_VARIABLES');
    };

    const cacheKey = cacheKeys.courseProgress(userId, courseId);
    const cached = await CacheService.get(cacheKey);

    if(cached) {
        return res.status(200).json(cached);
    };

    const courses = await prisma.course.findUnique({
        where: {
            id: courseId,
        },
        select: {
            totalQuestions: true,
        },
    });

    const Usercourses = await prisma.userCourse.findUnique({
        where: {
            userId_courseId: {
                userId: userId,
                courseId: courseId,
            }
        },
        select: {
            totalQuestions: true,
        }
    });

    const result = {
        status: "success",
        totalCourseQuestions: courses,
        totalQuestionsAttempted: Usercourses,
    };
    await CacheService.set(cacheKey, result, 21600);

    return res.status(200).json(result);
});

// Weak point practice
export const weakPointPractice = catchAsync(async (req: AuthenticatedRequest, res: Response) => {
    wideLogger.addCtx('action', 'get_weak_questions');

    const userId = req.user?.id;
    const { courseId } = req.params as { courseId: string };

    if (!userId) {
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    if (!courseId) {
        throw new AppError('Course ID not defined!', 400, 'UNDEFINED_VARIABLES');
    };

    // Check enrollment — cache first
    const enrollmentCacheKey = cacheKeys.enrollment(userId, courseId);
    let enrollment = await CacheService.get(enrollmentCacheKey);

    if (!enrollment) {
        enrollment = await prisma.userCourse.findUnique({
            where: { userId_courseId: { userId, courseId } },
        });
    };

    if (!enrollment) {
        throw new AppError('You are not enrolled in this course', 403, 'NOT_ENROLLED');
    };

    await CacheService.set(enrollmentCacheKey, enrollment, 10368000); // 4 months

    // Check weak points cache
    const weakCacheKey = cacheKeys.weakPoint(userId, courseId);
    const cachedWeak = await CacheService.get(weakCacheKey);

    if (cachedWeak) {
        return res.status(200).json(cachedWeak);
    }

    // Fetch weak questions — same select shape as startQuiz
    const weakUserQuestions = await prisma.userQuestion.findMany({
        where: {
            userId,
            isWeakPoint: true,
            question: {
                courseId: courseId,
            }
        },
        select: {
            consecutiveCorrect: true,
            lastAttempted: true,
            question: {
                select: {
                    id: true,
                    question: true,
                    options: true,
                    correctAnswer: true,
                    correctExplanation: true,
                    explanationOne: true,
                    explanationTwo: true,
                    explanationThree: true,
                }
            }
        },
        orderBy: {
            lastAttempted: 'asc',
        }
    })

    const result = {
        status: 'success',
        courseId,
        totalWeakPoints: weakUserQuestions.length,
        // Answers stripped — client receives them after submission via quiz complete endpoint.
        weakQuestions: weakUserQuestions.map(uq => ({
            id: uq.question.id,
            question: uq.question.question,
            options: uq.question.options,
            consecutiveCorrect: uq.consecutiveCorrect,
            lastAttempted: uq.lastAttempted,
        }))
    };

    await CacheService.set(weakCacheKey, result, 21600);

    wideLogger.addCtx('weak_questions_result', 'success');

    return res.status(200).json(result);
});

// Recetnn quizzes
export const getRecentQuizzes = catchAsync(async (req: AuthenticatedRequest, res: Response) => {
    wideLogger.addCtx('action', 'get_recent_quizzes');

    const userId = req.user?.id;

    if (!userId) {
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    const cacheKey = cacheKeys.recentQuiz(userId);
    const cached = await CacheService.get(cacheKey);

    if (cached) {
        return res.status(200).json(cached);
    };

    // Fetch last 5 completed quiz sessions
    const recentSessions = await prisma.quizSession.findMany({
        where: {
            userId,
            completedAt: { not: null }   
        },
        orderBy: {
            completedAt: 'desc'         
        },
        take: 5,
        select: {
            id: true,
            mode: true,
            score: true,
            course: {
                select: {
                    id: true,
                    courseCode: true,
                    courseName: true,
                }
            }
        }
    });

    const result = {
        status: "success",
        ...recentSessions,
    };

    await CacheService.set(cacheKey, result, 21600); // 6 hours

    wideLogger.addCtx('recent_quizzes_result', 'success');

    return res.status(200).json(result);
});