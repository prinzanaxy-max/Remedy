import type { Response } from "express";
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import { prisma } from "../config/prisma.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { wideLogger } from "../utils/wideLogger.js";
import { catchAsync } from "../utils/catchAsync.js";
import { AppError } from "../utils/AppError.js";
import { cacheKeys, CacheService } from "../utils/cache.js";
import { sendNotification } from "../services/notification.service.js";

dayjs.extend(utc);

export const stats = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    if(!userId) {
        wideLogger.addCtx('action', 'accuracy_per_quiz_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };
    const cacheKey = cacheKeys.userStats(userId);

    const cached = await CacheService.get(cacheKey);
    if(cached) {
        return res.status(200).json(cached);
    };

    const userCourses = await prisma.userCourse.findMany({
        where: { 
            userId: userId 
        },
        select: {
            totalQuestions: true,
            sumAccuracy: true,
            quizCount: true,
        }
    });

    const user = await prisma.user.findUnique({
        where: {
            id: userId,
        },
        select: {
            rankScore: true,
        }
    });

    if(!user) {
        wideLogger.addCtx('dashboard_stats', 'unauthorized_user');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    if(!userCourses) {
        wideLogger.addCtx('action', 'user_not_found');
        throw new AppError('User not found!', 404, 'USER_NOT_FOUND');
    };

    const xpEarned = user.rankScore;
    let totalQuestionsSum = 0;
    let accuracySum = 0;
    let quizCount = 0;

    for(const userCourse of userCourses) {
        totalQuestionsSum += userCourse.totalQuestions || 0;
        accuracySum += userCourse.sumAccuracy || 0;
        quizCount += userCourse.quizCount;
    };

    accuracySum = quizCount > 0 ? accuracySum / quizCount : 0;
    const result = {
        status: 'success',
        xpEarned: xpEarned,
        questionsAttempted: totalQuestionsSum,
        accuracy: accuracySum
    };

    await CacheService.set(cacheKey, result, 21600); //6 hours

    wideLogger.addCtx('action', 'dashboard_stats_success');
    return res.status(200).json(result);
});

export const streak = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    if(!userId) {
        wideLogger.addCtx('action', 'accuracy_per_quiz_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    const cacheKey = cacheKeys.userStreak(userId);

    const cached = await CacheService.get(cacheKey);
    if(cached) {
        return res.status(200).json(cached);
    };

    const session = await prisma.quizSession.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
    });

    // Original code had startDay/endDay names swapped AND checked >= endOfDay (23:59:59),
    // making didQuiz effectively always false and crashing case 1.
    const todayStart = dayjs.utc().startOf('day');
    const didQuiz = session?.createdAt
        ? dayjs.utc(session.createdAt).valueOf() >= todayStart.valueOf()
        : false;

    const getMilestones = (streak: number) => ({
        isDayTwo:        streak >= 2,
        isWeeklyWarrior: streak >= 7,
        isBiWeekly:      streak >= 14,
        isTriWeekly:     streak >= 21,
        isMonthlyLegend: streak >= 30,
        isDoubleMonth:   streak >= 60,
        isTripleMonth:   streak >= 90,
        isQuadMonthly:   streak >= 120,
        isSemesterChamp: streak >= 180,
    });

    const now = dayjs.utc();
    const midnight = now.endOf('day');
    const TTL = midnight.diff(now, 'second');

    const userStreak = await prisma.streak.findUnique({
        where: {
            userId: userId,
        },
    });

    if(!userStreak) {
        const newStreak = await prisma.streak.upsert({
            where: { userId },
            create: {
                userId,
                currentStreak: 1,
                longestStreak: 1,
                lastActiveDate: now.toDate(),
            },
            update: {},
        });
        wideLogger.addCtx('action', 'create_streak');

        const result = {
            status: 'success',
            currentStreak: newStreak.currentStreak,
            longestStreak: newStreak.longestStreak,
            ...getMilestones(newStreak.currentStreak),
        };
        await CacheService.set(cacheKey, result, TTL);
        
        return res.status(201).json(result);
    };

    const lastActive = dayjs.utc(userStreak.lastActiveDate).startOf('day');
    const today = dayjs.utc().startOf('day');

    const diffInDays = today.diff(lastActive, 'day');

    switch (diffInDays) {
        case 0: {
            // Same day - No new streak!
            await CacheService.set(cacheKey, userStreak, TTL);
            wideLogger.addCtx('action', 'streak_already_active_today');

            const result = {
                status: 'success',
                currentStreak: userStreak.currentStreak,
                longestStreak: userStreak.longestStreak,
                ...getMilestones(userStreak.currentStreak),
            };

            return res.status(200).json(result);
        };
        
        case 1: {
            // Last active was yesterday. Only increment if user took a  quiz today.
            // If not, return current streak unchanged, but they still have until midnight.
            if (!didQuiz) {
                const result = {
                    status: 'success',
                    currentStreak: userStreak.currentStreak,
                    longestStreak: userStreak.longestStreak,
                    ...getMilestones(userStreak.currentStreak),
                };
                // don't cache yet, the state can change once they complete a quiz today.
                return res.status(200).json(result);
            }

            const newStreak = userStreak.currentStreak + 1;
            const updatedStreak = await prisma.streak.update({
                where: { userId },
                data: {
                    currentStreak: newStreak,
                    longestStreak: Math.max(userStreak.longestStreak, newStreak),
                    lastActiveDate: now.toDate(),
                    ...getMilestones(newStreak),
                },
            });

            const result = {
                status: 'success',
                currentStreak: updatedStreak.currentStreak,
                longestStreak: updatedStreak.longestStreak,
                ...getMilestones(updatedStreak.currentStreak),
            };

            await CacheService.set(cacheKey, result, TTL);
            wideLogger.addCtx('action', 'streak_incremented');
            wideLogger.addCtx('current_streak', newStreak);
            return res.status(200).json(result);
        };

        default: {
            // Streak killed!
            const updatedStreak = await prisma.streak.update({
                where: {
                    userId: userId,
                },
                data: {
                    currentStreak: 1,
                    lastActiveDate: now.toDate(),
                    ...getMilestones(1),
                },
            });

            await sendNotification(userId, {
                title: 'Streak Killed 😭',
                body: 'Start a new one today — comeback stories are the best ones 💪',
                url: '/dashboard',
            });

            const result = {
                status: 'success',
                currentStreak: updatedStreak.currentStreak,
                longestStreak: updatedStreak.longestStreak,
                ...getMilestones(updatedStreak.currentStreak),
            };

            await CacheService.set(cacheKey, result, TTL);
            wideLogger.addCtx('action', 'streak_reset');
            return res.status(200).json(result);
        };
    };
});