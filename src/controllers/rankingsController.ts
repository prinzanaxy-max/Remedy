import type { NextFunction, Response } from "express";
import { prisma } from "../config/prisma.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { wideLogger } from "../utils/wideLogger.js";
import { catchAsync } from "../utils/catchAsync.js";
import { AppError } from "../utils/AppError.js";
import { cacheKeys, CacheService } from "../utils/cache.js";
import { sendNotification } from "../services/notification.service.js";

// Collage ranking
export const collageRankings = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    if(!userId) {
        wideLogger.addCtx('action', 'collage_rankings_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    const currentUser = await prisma.user.findUnique({
        where: {
            id: userId
        },
        select: {
            id: true,
            fullName: true,
            rankScore: true,
            overallAccuracy: true,
            college: true,
        },
    });

    if(!currentUser) {
        throw new AppError('Current user not found!', 404, 'NOT_FOUND');
    };

    const cacheKey = cacheKeys.collegeRanking(currentUser.college);

    const cached = await CacheService.get(cacheKey);
    if(cached) {
        return res.status(200).json(cached);
    };

    const [topUsers, usersAhead] = await prisma.$transaction([
        prisma.user.findMany({
            where: {
                college: currentUser.college,
            },
            orderBy: [
                { rankScore: 'desc' },
                { createdAt: 'asc' },  // deterministic tiebreaker — same 50 every time
            ],
            take: 50,
            select: {
                id: true,
                fullName: true,
                rankScore: true,
                overallAccuracy: true,
            },
        }),
        prisma.user.count({
            where: {
                college: currentUser.college,
                rankScore: {
                    gt: currentUser.rankScore,
                },
            },
        }),
    ]);

    const currentUserRank = usersAhead + 1;

    const collageKey = cacheKeys.collageRankCache(userId);
    const previousRank = await CacheService.get<{ currentRank: number }>(collageKey);
    await CacheService.set(collageKey, { currentRank: currentUserRank, prevRank: previousRank?.currentRank ?? null, usersAhead, userId });

    const result = {
        status: 'success',
        rankings: topUsers,
        currentUser: {
            id: currentUser.id,
            fullName: currentUser.fullName,
            rankScore: currentUser.rankScore,
            overallAccuracy: currentUser.overallAccuracy,
            rank: currentUserRank
        }
    };
    await CacheService.set(cacheKey, result, 21600);

    return res.status(200).json(result);
});

// Faculty ranking
export const facultyRankings = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    if(!userId) {
        wideLogger.addCtx('action', 'faculty_rankings_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    const currentUser = await prisma.user.findUnique({
        where: {
            id: userId
        },
        select: {
            id: true,
            facultyId: true,
            college: true,
            fullName: true,
            rankScore: true,
            overallAccuracy: true,
        },
    });

    if(!currentUser) {
        throw new AppError('Current user not found!', 404, 'NOT_FOUND');
    };

    const cacheKey = cacheKeys.facultyRanking(currentUser.college ?? '', currentUser.facultyId ?? '');

    const cached = await CacheService.get(cacheKey);
    if(cached) {
        return res.status(200).json(cached);
    };

    const [topUsers, usersAhead] = await prisma.$transaction([
        prisma.user.findMany({
            where: {
                college: currentUser.college,
                facultyId: currentUser.facultyId,
            },
            orderBy: [
                { rankScore: 'desc' },
                { createdAt: 'asc' },
            ],
            take: 50,
            select: {
                id: true,
                fullName: true,
                rankScore: true,
                overallAccuracy: true,
            },
        }),
        prisma.user.count({
            where: {
                college: currentUser.college,
                facultyId: currentUser.facultyId,
                rankScore: {
                    gt: currentUser.rankScore
                },
            },
        }),
    ]);

    const currentUserRank = usersAhead + 1;
    
    const collageKey = cacheKeys.facultyRankCache(userId);
    const previousRank = await CacheService.get<{ currentRank: number }>(collageKey);
    await CacheService.set(collageKey, { currentRank: currentUserRank, prevRank: previousRank?.currentRank ?? null, usersAhead, userId });

    const result = {
        status: 'success',
        rankings: topUsers,
        currentUser: {
            id: currentUser.id,
            fullName: currentUser.fullName,
            rankScore: currentUser.rankScore,
            overallAccuracy: currentUser.overallAccuracy,
            rank: currentUserRank
        }
    };
    await CacheService.set(cacheKey, result, 21600);

    return res.status(200).json(result);
});

// Program rankings
export const programeRankings = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    if(!userId) {
        wideLogger.addCtx('action', 'program_rankings_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    const currentUser = await prisma.user.findUnique({
        where: {
            id: userId
        },
        select: {
            id: true,
            programId: true,
            facultyId: true,
            college: true,
            fullName: true,
            rankScore: true,
            overallAccuracy: true,
        },
    });

    if(!currentUser) {
        throw new AppError('Current user not found!', 404, 'NOT_FOUND');
    };

    const cacheKey = cacheKeys.programRanking(currentUser.college ?? '', currentUser.facultyId ?? '', currentUser.programId ?? '');

    const cached = await CacheService.get(cacheKey);
    if(cached) {
        return res.status(200).json(cached);
    };

    const [topUsers, usersAhead] = await prisma.$transaction([
        prisma.user.findMany({
            where: {
                college: currentUser.college,
                facultyId: currentUser.facultyId,
                programId: currentUser.programId,
            },
            orderBy: [
                { rankScore: 'desc' },
                { createdAt: 'asc' },
            ],
            take: 50,
            select: {
                id: true,
                fullName: true,
                rankScore: true,
                overallAccuracy: true,
            },
        }),
        prisma.user.count({
            where: {
                college: currentUser.college,
                facultyId: currentUser.facultyId,
                programId: currentUser.programId,
                rankScore: {
                    gt: currentUser.rankScore
                },
            },
        }),
    ]);

    const currentUserRank = usersAhead + 1;
    
    const collageKey = cacheKeys.programRankCache(userId);
    const previousRank = await CacheService.get<{ currentRank: number }>(collageKey);
    await CacheService.set(collageKey, { currentRank: currentUserRank, prevRank: previousRank?.currentRank ?? null, usersAhead, userId });

    const result = {
        status: 'success',
        rankings: topUsers,
        currentUser: {
            id: currentUser.id,
            fullName: currentUser.fullName,
            rankScore: currentUser.rankScore,
            overallAccuracy: currentUser.overallAccuracy,
            rank: currentUserRank
        }
    };
    await CacheService.set(cacheKey, result, 21600);

    return res.status(200).json(result);
});

// Course rankings
export const courseRanking = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    const { courseId } = req.params as { courseId: string };
    if(!userId) {
        wideLogger.addCtx('action', 'course_rankings_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    const course = await prisma.course.findUnique({
        where: {
            id: courseId,
        },
        select: {
            courseCode: true,
        }
    });

    if(!course) {
        wideLogger.addCtx('fail', 'course_rankings_invalid_courseId');
        throw new AppError('Invalid course Id!', 401, 'INVALID_COURSE_ID');
    };

    const currentUser = await prisma.user.findUnique({
        where: {
            id: userId
        },
        select: {
            id: true,
            programId: true,
            facultyId: true,
            college: true,
            fullName: true,
            rankScore: true,
            overallAccuracy: true,
        },
    });

    if(!currentUser) {
        throw new AppError('Current user not found!', 404, 'NOT_FOUND');
    };

    const cacheKey = cacheKeys.courseRanking(courseId, currentUser.college ?? '');

    const cached = await CacheService.get(cacheKey);
    if(cached) {
        return res.status(200).json(cached);
    };

    const [topUsers, usersAhead] = await prisma.$transaction([
        prisma.user.findMany({
            where: {
                college: currentUser.college,
                facultyId: currentUser.facultyId,
                userCourses: {
                    some: {
                        courseId: courseId,
                    },
                },
            },
            orderBy: [
                { rankScore: 'desc' },
                { createdAt: 'asc' },
            ],
            take: 50,
            select: {
                id: true,
                fullName: true,
                rankScore: true,
                overallAccuracy: true,
            },
        }),
        prisma.user.count({
            where: {
                college: currentUser.college,
                facultyId: currentUser.facultyId,
                userCourses: {
                    some: {
                        courseId: courseId,
                    },
                },
                rankScore: {
                    gt: currentUser.rankScore,
                },
            },
        }),
    ]);

    const currentUserRank = usersAhead + 1;

    const collageKey = cacheKeys.courseRankCache(userId, courseId);
    const previousRank = await CacheService.get(userId) || 'No rank yet';
    await CacheService.set(collageKey, { currentRank: currentUserRank, prevRank: previousRank, usersAhead: usersAhead, userId: userId, courseId: courseId, courseCode: course.courseCode });

    const result = {
        status: 'success',
        rankings: topUsers,
        currentUser: {
            id: currentUser.id,
            fullName: currentUser.fullName,
            rankScore: currentUser.rankScore,
            overallAccuracy: currentUser.overallAccuracy,
            rank: currentUserRank
        }
    };
    await CacheService.set(cacheKey, result, 21600);
    
    return res.status(200).json(result);
});