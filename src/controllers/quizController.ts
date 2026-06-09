import type { NextFunction, Response } from "express";
import { prisma } from "../config/prisma.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { wideLogger } from "../utils/wideLogger.js";
import { catchAsync } from "../utils/catchAsync.js";
import { AppError } from "../utils/AppError.js";
import { cacheKeys, CacheService } from "../utils/cache.js";
import dayjs from 'dayjs';

interface RawQuestion {
    id: string;
    courseId: string;
    courseCode: string;
    courseName: string;
    question: string;
    options: string[];
    correctAnswer: string;
    correctExplanation: string;
    explanationOne: string;
    explanationTwo: string;
    explanationThree: string;
};

type UserWithRank = { college: string | null; facultyId: string | null; programId: string | null };

async function bustRankingCaches(userId: string, courseId: string, user: UserWithRank) {
    const deletes: Promise<void>[] = [
        CacheService.delete(cacheKeys.userStats(userId)),
        CacheService.delete(cacheKeys.courseProgress(userId, courseId)),
        CacheService.delete(cacheKeys.weakPoint(userId, courseId)),
        CacheService.delete(cacheKeys.recentQuiz(userId)),
        CacheService.delete(cacheKeys.userStreak(userId)),
        CacheService.delete(cacheKeys.courseRanking(courseId, user.college ?? '')),
    ];
    if (user.college) {
        deletes.push(CacheService.delete(cacheKeys.collegeRanking(user.college)));
    }
    if (user.college && user.facultyId) {
        deletes.push(CacheService.delete(cacheKeys.facultyRanking(user.college, user.facultyId)));
    }
    if (user.college && user.facultyId && user.programId) {
        deletes.push(CacheService.delete(cacheKeys.programRanking(user.college, user.facultyId, user.programId)));
    }
    await Promise.all(deletes);
}

export const startQuiz = catchAsync(async (req: AuthenticatedRequest, res: Response) => {
    wideLogger.addCtx('action', 'start_quiz');
    const userId = req.user?.id;
    const { mode } = req.body;
    const { courseId } = req.params as { courseId: string };

    if (!userId) {
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    if (!courseId || !mode) {
        throw new AppError('Quiz mode or course ID not defined!', 400, 'UNDEFINED_VARIABLES');
    };

    if (!['FLOW', 'EXAM'].includes(mode)) {
        throw new AppError('Mode must be FLOW or EXAM', 400, 'INVALID_MODE');
    };

    const caheKey = cacheKeys.enrollment(userId, courseId);
    let enrollment = await CacheService.get(caheKey);

    if(!enrollment) {
        enrollment = await prisma.userCourse.findUnique({
            where: { userId_courseId: { userId, courseId } },
        });
    };

    if (!enrollment) {
        throw new AppError('You are not enrolled in this course', 403, 'NOT_ENROLLED');
    };

    await CacheService.set(caheKey, enrollment, 10368000); // 4 months

    let quizQuestions = [];

    const weakQuestions = await prisma.userQuestion.findMany({
        where: {
            userId,
            isWeakPoint: true,
            question: {
                courseId: courseId,
            }
        },
        select: {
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
        take: 5,
    });

    const weakQuestionIds = weakQuestions.map((q) => q.question.id);
    const weakQuestionData = weakQuestions.map((q) => q.question);
    quizQuestions.push(...weakQuestionData);

    const remaining = 10 - quizQuestions.length;

    const cacheKey = cacheKeys.question(courseId);
    let allQuestions = await CacheService.get(cacheKey);

    if(!allQuestions) {
        allQuestions = await prisma.question.findMany({
            where: {
                courseId: courseId,
            }
        });

        await CacheService.set(cacheKey, allQuestions, 10368000); // 4 months
    };

    // Fisher-Yates Shuffling Algorithm
    function shuffle<T>(array: T[]): T[] {
        for(let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [array[i], array[j]] = [array[j]!, array[i]!];
        }
        return array;
    };

    const shuffled = shuffle([...allQuestions])
                .filter((q: any) => !weakQuestionIds
                .includes(q.id)).slice(0, remaining);

    quizQuestions.push(...shuffled);

    quizQuestions = quizQuestions.sort(() => Math.random() - 0.5);

    const session = await prisma.quizSession.create({
        data: {
            userId: userId,
            courseId: courseId,
            mode: mode,
            questionsAnswered: 0,
            correctQuestions: 0,
        },
        select: {
            id: true,
            userId: true,
            courseId: true,
            completedAt: true,
        }
    });
    const sessionCaheKey = cacheKeys.sessionId(session.id);
    await CacheService.set(sessionCaheKey, session, 3600); // 60 mins

    // Full question data (including answers) cached server-side for scoring.
    const questionsWithAnswers = quizQuestions.map(q => ({
        id: q.id,
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        correctExplanation: q.correctExplanation,
        explanationOne: q.explanationOne,
        explanationTwo: q.explanationTwo,
        explanationThree: q.explanationThree,
    }));

    const quizCacheKey = cacheKeys.quizSession(session.id);
    await CacheService.set(quizCacheKey, questionsWithAnswers, 3600);

    // Strip answer data before sending to client.
    const questionsForClient = questionsWithAnswers.map((q) => ({
        id: q.id,
        question: q.question,
        options: q.options,
    }));

    if(mode === 'FLOW') {
        return res.status(201).json({
            status: 'success',  
            message: 'Quiz session created!',
            data: {
                sessionId: session.id,
                questions: questionsWithAnswers,
            }
        });
    }else if(mode === 'EXAM') {
        return res.status(201).json({
            status: 'success',  
            message: 'Quiz session created!',
            data: {
                sessionId: session.id,
                questions: questionsForClient,
            }
        });
    };
});

export const completeQuizResults = catchAsync(async (req: AuthenticatedRequest, res: Response) => {
    wideLogger.addCtx('action', 'submit_answer');
    const userId = req.user?.id;
    const { sessionId, answers } = req.body;
    /*
        answers: [
            { questionId: string, selectedAnswer: string },
            ...other answers
        ]
        EXAM mode timeout: frontend sends whatever was answered — unanswered ones marked wrong
    */

    if (!userId) {
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    if (!sessionId || !answers) {
        throw new AppError('sessionId, questionId and selectedAnswers are required', 400, 'MISSING_FIELDS');
    };

    const sessionCaheKey = cacheKeys.sessionId(sessionId);
    let session = await CacheService.get(sessionCaheKey);
    
    if(!session) {
        session = await prisma.quizSession.findUnique({
            where: { id: sessionId },
            select: {
                userId: true,    // required for ownership check below
                courseId: true,
                completedAt: true,
                createdAt: true,
                mode: true,
            }
        });
    };

    // Null-check BEFORE the ownership check
    if (!session) {
        throw new AppError('Quiz session not found', 404, 'SESSION_NOT_FOUND');
    };

    if (session.userId !== userId) {
        throw new AppError('Unauthorized', 403, 'FORBIDDEN')
    };

    if (session.completedAt) {
        throw new AppError('Quiz session already completed', 400, 'SESSION_ALREADY_COMPLETED');
    };
    // Original bug: `endTime > startTime` is ALWAYS true (endTime = start + 11 min),
    // so every EXAM submission was rejected. Fixed to: has the deadline already passed?
    if (session.mode === 'EXAM' && session.createdAt) {
        const startTime = new Date(session.createdAt);
        const endTime   = new Date(startTime.getTime() + 11 * 60 * 1000);
        if (endTime < new Date()) {
            throw new AppError('Quiz session expired!', 403, 'SESSION_EXPIRED');
        };
    };

    const quizCacheKey = cacheKeys.quizSession(sessionId);
    let cachedQuestions: RawQuestion[] | null = await CacheService.get(quizCacheKey);

    const courseId = session.courseId;
    let correctAnswers = [];
    let correctCount = 0;
    let wrongCount = 0;

    if (!cachedQuestions) {
        const questions = await prisma.question.findMany({
            where: {
                id:{
                    in:  answers.map((a: any) => a.questionId)
                }
            }
        });

        if (!questions) {
            throw new AppError('Questions not found', 404, 'QUESTIONS_NOT_FOUND');
        };

        for(const answer of answers) {
            const question = questions.find(
                q => q.id === answer.questionId
            );

            if(!question) continue;
            const isCorrect = answer.selectedAnswer === question.correctAnswer;

            if(isCorrect) {
                correctCount++;
                correctAnswers.push({
                    questionId: question.id,
                    question: question.question,
                    correctAnswer: question.correctAnswer,
                    userAnswer: answer.selectedAnswer,
                    correctExplanation: question.correctExplanation,
                    explanationOne: question.explanationOne,
                    explanationTwo: question.explanationTwo,
                    explanationThree: question.explanationThree,
                });

                const existing = await prisma.userQuestion.findUnique({
                    where: { 
                        userId_questionId: { 
                            userId, 
                            questionId: question.id 
                        } 
                    }
                });

                const newConsecutive = (existing?.consecutiveCorrect ?? 0) + 1;

                await prisma.userQuestion.upsert({
                    where: { userId_questionId: { userId, questionId: question.id } },
                    create: {
                        userId,
                        questionId: question.id,
                        isWeakPoint: false,
                        consecutiveCorrect: 1,
                        lastAttempted: new Date()
                    },
                update: {
                        consecutiveCorrect: newConsecutive,
                        isWeakPoint: newConsecutive >= 3 ? false : (existing?.isWeakPoint ?? false),
                        lastAttempted: new Date()
                    }
                });
            }else {
                wrongCount++;
                await prisma.userQuestion.upsert({
                    where: { 
                        userId_questionId: { 
                            userId, 
                            questionId: question.id 
                        } 
                    },
                    create: {
                        userId,
                        questionId: question.id,
                        isWeakPoint: true,
                        consecutiveCorrect: 0,
                        lastAttempted: new Date()
                    },
                    update: {
                        consecutiveCorrect: 0,
                        isWeakPoint: true,
                        lastAttempted: new Date()
                    }
                });
            }
        };
    }else {
        for(const answer of answers) {
        const question = cachedQuestions.find(
            q => q.id === answer.questionId
        );
        if (!question) continue;

        const isCorrect = answer.selectedAnswer === question.correctAnswer;

        if(isCorrect) {
            correctCount++;
            correctAnswers.push({
                questionId: question.id,
                question: question.question,
                correctAnswer: question.correctAnswer,
                userAnswer: answer.selectedAnswer,
                correctExplanation: question.correctExplanation,
                explanationOne: question.explanationOne,
                explanationTwo: question.explanationTwo,
                explanationThree: question.explanationThree,
            });

            const existing = await prisma.userQuestion.findUnique({
                where: { 
                    userId_questionId: { 
                        userId, 
                        questionId: question.id 
                    } 
                }
            });

            const newConsecutive = (existing?.consecutiveCorrect ?? 0) + 1;

            await prisma.userQuestion.upsert({
                where: {
                    userId_questionId: {
                        userId, 
                        questionId: question.id 
                    } 
                },
                create: {
                    userId,
                    questionId: question.id,
                    isWeakPoint: false,
                    consecutiveCorrect: 1,
                    lastAttempted: new Date()
                },
                update: {
                    consecutiveCorrect: newConsecutive,
                    isWeakPoint: newConsecutive >= 3 ? false : (existing?.isWeakPoint ?? false),
                    lastAttempted: new Date()
                }
            });
        }else {
            wrongCount++;
            await prisma.userQuestion.upsert({
                where: { 
                    userId_questionId: { 
                        userId, 
                        questionId: question.id 
                    } 
                },
                create: {
                    userId,
                    questionId: question.id,
                    isWeakPoint: true,
                    consecutiveCorrect: 0,
                    lastAttempted: new Date()
                },
                update: {
                    consecutiveCorrect: 0,
                    isWeakPoint: true,
                    lastAttempted: new Date()
                }
            });
        }
    };
    }

    const today = dayjs.utc().startOf('day').toDate()

    await prisma.studyActivity.upsert({
        where: {
            userId_date: { userId, date: today }
        },
        create: {
            userId,
            date: today,
            quizCount: 1
        },
        update: {
            quizCount: { increment: 1 }
        }
    });

    // Update quizSession
    const  questionsAnswered = correctCount + wrongCount;
    const score = correctCount;

    const quizSession = await prisma.quizSession.update({
        where: {
            id: sessionId
        },
        data: {
            score: score,
            correctQuestions: correctCount,
            questionsAnswered: questionsAnswered,
            completedAt: new Date()
        }
    });

    // Update userCourse
    const userCourse = await prisma.userCourse.findUnique({
        where: { 
            userId_courseId: { 
                userId, 
                courseId: session.courseId 
            } 
        },
        select: {
            quizCount: true,
            correctQuestions: true,
            xpEarned: true,
        }
    });
    if(!userCourse) {
        throw new AppError('User course not found!', 400, 'USER_COURSE_NOT_FOUND');
    };

    const totalQuestions = quizSession.questionsAnswered;
    // Per-quiz accuracy (0–100 %). sumAccuracy is averaged by quizCount in dashboard stats.
    const accuracy = totalQuestions > 0 ? (score / totalQuestions) * 100 : 0;
    const xpEarned = (totalQuestions * 0.6) + (accuracy * 0.4);

    const stats = await prisma.userCourse.update({
        where: { 
            userId_courseId: { 
                userId, 
                courseId: session.courseId 
            } 
        },
        data: {
            correctQuestions: { 
                increment: score 
            },
            totalQuestions: {
                increment: totalQuestions
            },
            sumAccuracy: {
                increment: accuracy,
            },
            quizCount: {
                increment: 1
            },
            xpEarned: {
                increment: xpEarned
            },
            lastAttempted: new Date()
        }
    });

    // Update rankscore + overall accuracy on user
    const allUserCourses = await prisma.userCourse.findMany({
        where: {
            userId: userId,
        },
        select: {
            xpEarned: true,
            sumAccuracy: true,
            quizCount: true,
        }
    });

    let xp = 0;
    let sumAccuracyTotal = 0;
    let quizCountTotal = 0;
    for(const uc of allUserCourses) {
        xp += uc.xpEarned;
        sumAccuracyTotal += uc.sumAccuracy || 0;
        quizCountTotal += uc.quizCount;
    };
    // Same formula as /dashboard/stats
    const overallAccuracy = quizCountTotal > 0 ? sumAccuracyTotal / quizCountTotal : 0;

    const userRankScore = await prisma.user.update(({
        where: {
            id: userId
        },
        data: {
            rankScore: xp,
            overallAccuracy: overallAccuracy,
        }
    }));

    await bustRankingCaches(userId, session.courseId, userRankScore);

    return res.status(200).json({
        status: 'success',
        message: 'Quiz Completed!',
        stats: {
            score: score,
            correctAnswers: correctCount,
            wrongAnswers: wrongCount,
            xpEarned: xpEarned,
            accuracy: stats.sumAccuracy,
        },
        answers: correctAnswers,
    });
});

// Retry quiz logic same as complete quiz but total questions and quiz count remain the same
export const retryQuizResults = catchAsync(async (req: AuthenticatedRequest, res: Response) => {
    wideLogger.addCtx('action', 'retry_quiz_answer');
    const userId = req.user?.id;
    const { sessionId, answers } = req.body;
    /*
        answers: [
            { questionId: string, selectedAnswer: string },
            ...other answers
        ]
        EXAM mode timeout: frontend sends whatever was answered — unanswered ones marked wrong
    */

    if (!userId) {
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    if (!sessionId || !answers) {
        throw new AppError('sessionId, questionId and selectedAnswers are required', 400, 'MISSING_FIELDS');
    };

    const sessionCaheKey = cacheKeys.sessionId(sessionId);
    let session = await CacheService.get(sessionCaheKey);
    
    if(!session) {
        session = await prisma.quizSession.findUnique({
            where: { id: sessionId },
            select: {
                userId: true,    // required for ownership check below
                courseId: true,
                completedAt: true,
            }
        });
    };

    if (!session) {
        throw new AppError('Quiz session not found', 404, 'SESSION_NOT_FOUND');
    };

    if (session.userId !== userId) {
        throw new AppError('Unauthorized', 403, 'FORBIDDEN');
    };
    
    const quizCacheKey = cacheKeys.quizSession(sessionId);
    let cachedQuestions: RawQuestion[] | null = await CacheService.get(quizCacheKey);

    let correctAnswers = [];
    let correctCount = 0;
    let wrongCount = 0;

    if (!cachedQuestions) {
        const questions = await prisma.question.findMany({
            where: {
                id:{
                    in:  answers.map((a: any) => a.questionId)
                }
            }
        });

        if (!questions) {
            throw new AppError('Question not found', 404, 'QUESTION_NOT_FOUND');
        };

        for(const answer of answers) {
            const question = questions.find(
                q => q.id === answer.questionId
            );

            if(!question) continue;
            const isCorrect = answer.selectedAnswer === question.correctAnswer;

            if(isCorrect) {
                correctCount++;
                correctAnswers.push({
                    questionId: question.id,
                    question: question.question,
                    correctAnswer: question.correctAnswer,
                    userAnswer: answer.selectedAnswer,
                    correctExplanation: question.correctExplanation,
                    explanationOne: question.explanationOne,
                    explanationTwo: question.explanationTwo,
                    explanationThree: question.explanationThree,
                });

                const existing = await prisma.userQuestion.findUnique({
                    where: { 
                        userId_questionId: { 
                            userId, 
                            questionId: question.id 
                        } 
                    }
                });

                const newConsecutive = (existing?.consecutiveCorrect ?? 0) + 1;

                await prisma.userQuestion.upsert({
                    where: { userId_questionId: { userId, questionId: question.id } },
                    create: {
                        userId,
                        questionId: question.id,
                        isWeakPoint: false,
                        consecutiveCorrect: 1,
                        lastAttempted: new Date()
                    },
                    update: {
                        consecutiveCorrect: newConsecutive,
                        isWeakPoint: newConsecutive >= 3 ? false : (existing?.isWeakPoint ?? false),
                        lastAttempted: new Date()
                    }
                });
            }else {
                wrongCount++;
                await prisma.userQuestion.upsert({
                    where: { 
                        userId_questionId: { 
                            userId, 
                            questionId: question.id 
                        } 
                    },
                    create: {
                        userId,
                        questionId: question.id,
                        isWeakPoint: true,
                        consecutiveCorrect: 0,
                        lastAttempted: new Date()
                    },
                    update: {
                        consecutiveCorrect: 0,
                        isWeakPoint: true,
                        lastAttempted: new Date()
                    }
                });
            }
        };
    }else {
        for(const answer of answers) {
        const question = cachedQuestions.find(
            q => q.id === answer.questionId
        );
        if (!question) continue;

        const isCorrect = answer.selectedAnswer === question.correctAnswer;

        if(isCorrect) {
            correctCount++;
            correctAnswers.push({
                questionId: question.id,
                question: question.question,
                correctAnswer: question.correctAnswer,
                userAnswer: answer.selectedAnswer,
                correctExplanation: question.correctExplanation,
                explanationOne: question.explanationOne,
                explanationTwo: question.explanationTwo,
                explanationThree: question.explanationThree,
            });

            const existing = await prisma.userQuestion.findUnique({
                where: { 
                    userId_questionId: { 
                        userId, 
                        questionId: question.id 
                    } 
                }
            });

            const newConsecutive = (existing?.consecutiveCorrect ?? 0) + 1;

            await prisma.userQuestion.upsert({
                where: { userId_questionId: { userId, questionId: question.id } },
                create: {
                    userId,
                    questionId: question.id,
                    isWeakPoint: false,
                    consecutiveCorrect: 1,
                    lastAttempted: new Date()
                },
                update: {
                    consecutiveCorrect: newConsecutive,
                    isWeakPoint: newConsecutive >= 3 ? false : (existing?.isWeakPoint ?? false),
                    lastAttempted: new Date()
                }
            });
        }else {
            wrongCount++;
            await prisma.userQuestion.upsert({
                where: { 
                    userId_questionId: { 
                        userId, 
                        questionId: question.id 
                    } 
                },
                create: {
                    userId,
                    questionId: question.id,
                    isWeakPoint: true,
                    consecutiveCorrect: 0,
                    lastAttempted: new Date()
                },
                update: {
                    consecutiveCorrect: 0,
                    isWeakPoint: true,
                    lastAttempted: new Date()
                }
            });
        }
    };
    }

    const today = dayjs.utc().startOf('day').toDate()

    await prisma.studyActivity.upsert({
        where: {
            userId_date: { userId, date: today }
        },
        create: {
            userId,
            date: today,
            quizCount: 1
        },
        update: {
            quizCount: { increment: 1 }
        }
    });

    // Update quizSession
    const  questionsAnswered = correctCount + wrongCount;
    const score = correctCount;

    const quizSession = await prisma.quizSession.update({
        where: {
            id: sessionId
        },
        data: {
            score: score,
            correctQuestions: correctCount,
            questionsAnswered: questionsAnswered,
            completedAt: new Date()
        }
    });

    // Update userCourse
    const userCourse = await prisma.userCourse.findUnique({
        where: { 
            userId_courseId: { 
                userId, 
                courseId: session.courseId 
            } 
        },
        select: {
            quizCount: true,
            totalQuestions: true,
            correctQuestions: true,
        }
    });
    if(!userCourse) {
        throw new AppError('User course not found!', 400, 'USER_COURSE_NOT_FOUND');
    };

    // For a retry quiz results , totalQuestions and quizCount remains the same
    const totalQuestions = quizSession.questionsAnswered;
    const totalCorrect = userCourse.correctQuestions + score;
    const accuracy = totalCorrect > 0 ? (totalCorrect / userCourse.quizCount) * 10 : 0;
    const xpEarned = (totalQuestions * 0.6) + (accuracy * 0.4);

    const stats = await prisma.userCourse.update({
        where: { 
            userId_courseId: { 
                userId, 
                courseId: session.courseId 
            }
        },
        data: {
            totalQuestions: userCourse.totalQuestions,
            quizCount: userCourse.quizCount,
            sumAccuracy: {
                increment: accuracy
            },
            xpEarned: {
                increment: xpEarned
            },
            lastAttempted: new Date()
        }
    });

    // Update rankscore + overall accuracy on user
    const allUserCourses = await prisma.userCourse.findMany({
        where: {
            userId: userId,
        },
        select: {
            xpEarned: true,
            sumAccuracy: true,
            quizCount: true,
        }
    });

    let xp = 0;
    let sumAccuracyTotal = 0;
    let quizCountTotal = 0;
    for(const uc of allUserCourses) {
        xp += uc.xpEarned;
        sumAccuracyTotal += uc.sumAccuracy || 0;
        quizCountTotal += uc.quizCount;
    };
    // Same formula as /dashboard/stats — keeps "Overall Accuracy" consistent everywhere
    const overallAccuracy = quizCountTotal > 0 ? sumAccuracyTotal / quizCountTotal : 0;

    const userRankScore = await prisma.user.update(({
        where: {
            id: userId
        },
        data: {
            rankScore: xp,
            overallAccuracy: overallAccuracy,
        }
    }));

    await bustRankingCaches(userId, session.courseId, userRankScore);

    return res.status(200).json({
        status: 'success',
        message: 'Quiz Completed!',
        stats: {
            score: score,
            correctAnswers: correctCount,
            wrongAnswers: wrongCount,
            xpEarned: userRankScore.rankScore,
            accuracy: stats.sumAccuracy,
        },
        answers: correctAnswers,
    });
});