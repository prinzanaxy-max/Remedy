import { prisma } from "../config/prisma.js";
import cron from 'node-cron';
import dayjs from "dayjs";
import { sendNotification } from "../services/notification.service.js";
import { notificationQueue } from "../queue/notification.queue.js";
import { AppError } from "../utils/AppError.js";
import { CacheService } from "../utils/cache.js";

interface Reminder {
    remindAt: Date;
    id: string;
    userId: string;
    title: string;
    frequency: 'ONCE' | 'DAILY'| 'WEEKLY' ;
    note: string | null;
    sent: boolean;
    createdAt: Date;
    updatedAt: Date;
};
interface CachePattern {
    currentRank: string;
    prevRank: string;
    usersAhead: string;
    userId: string;
    courseId: string | null;
    courseCode: string | null;
};
type CacheKeyValue = Record<string,CachePattern>;

// Send rankings notification
export async function ranksReminder (reminder: Reminder) {
    try{
        const collageRanks: CacheKeyValue = await CacheService.get('collage:rank:cache:*') ?? {};
        const facultyRanks: CacheKeyValue = await CacheService.get('faculty:rank:cache:*') ?? {};
        const programRanks: CacheKeyValue = await CacheService.get('program:rank:cache:*') ?? {};
        const courseRanks: CacheKeyValue = await CacheService.get('course:rank:cache:*') ?? {};

        if(Object.keys(collageRanks).length > 0) {
            for(const rank of Object.values(collageRanks)) {
                if(parseInt(rank.currentRank) > parseInt(rank.prevRank)) {
                    await notificationQueue.add(
                        "send-rank-reminder",
                        {
                            userId: rank.userId,
                            title: `👀 Your collage rank dropped to #${rank.currentRank}`,
                            body: 'Do not let that slide 😤. Quick! Try a quiz session',
                        },
                        {
                            attempts: 3,
                            backoff: {
                                delay: 5000,
                                type: 'exponential'
                            },
                            repeat: {
                                pattern: '30 9 * * *',
                            },
                        },
                    );
                    rank.prevRank = rank.currentRank;
                    await CacheService.set(`collage:rank:cache:${rank.userId}`, rank, 21600);
                };
            }
        };

        if(Object.keys(facultyRanks).length > 0) {
            for(const rank of Object.values(facultyRanks)) {
                if(parseInt(rank.currentRank) > parseInt(rank.prevRank)) {
                    await notificationQueue.add(
                        "send-rank-reminder",
                        {
                            userId: rank.userId,
                            title: `👀 Your faculty rank dropped to #${rank.currentRank}`,
                            body: 'Do not let that slide 😤. Quick! Try a quiz session',
                        },
                        {
                            attempts: 3,
                            backoff: {
                                delay: 5000,
                                type: 'exponential'
                            },
                            repeat: {
                                pattern: '30 12 * * *',
                            },
                        },
                    );
                    rank.prevRank = rank.currentRank;
                    await CacheService.set(`faculty:rank:cache:${rank.userId}`, rank, 21600);
                };
            };
        };

        if(Object.keys(programRanks).length > 0) {
            for(const rank of Object.values(programRanks)) {
                if(parseInt(rank.currentRank) > parseInt(rank.prevRank)) {
                    await notificationQueue.add(
                        "send-rank-reminder",
                        {
                            userId: rank.userId,
                            title: `👀 Your program rank dropped to #${rank.currentRank}`,
                            body: 'Do not let that slide 😤. Quick! Try a quiz session',
                        },
                        {
                            attempts: 3,
                            backoff: {
                                delay: 5000,
                                type: 'exponential'
                            },
                            repeat: {
                                pattern: '30 15 * * *',
                            },
                        },
                    );
                    rank.prevRank = rank.currentRank;
                    await CacheService.set(`program:rank:cache:${rank.userId}`, rank, 21600);
                };
            };
        };

        if(Object.keys(courseRanks).length > 0) {
            for(const rank of Object.values(courseRanks)) {
                if(parseInt(rank.currentRank) > parseInt(rank.prevRank)) {
                    await notificationQueue.add(
                        "send-rank-reminder",
                        {
                            userId: rank.userId,
                            title: `👀 Your ${rank.courseCode} rank dropped to #${rank.currentRank}`,
                            body: 'Do not let that slide 😤. Quick! Try a quiz session',
                        },
                        {
                            attempts: 3,
                            backoff: {
                                delay: 5000,
                                type: 'exponential'
                            },
                            repeat: {
                                pattern: '30 9 * * *',
                            },
                        },
                    );
                    rank.prevRank = rank.currentRank;
                    await CacheService.set(
                        `course:rank:cache:${rank.userId}:${rank.courseId}` , 
                        rank, 
                        21600
                    );
                };
            };
        };
    }catch(error) {
        throw new AppError("Unable to schedule rankings reminder job on redis!", 500, 'REDIS_ERROR');
    };
};

// Create reminder queue
export async function createReminder (reminder: Reminder) {
    const delay = new Date(reminder.remindAt).getTime() - Date.now();
    const time = dayjs(reminder.remindAt);
    const minute = time.minute();
    const hour = time.hour();
    const day = time.day();

    if(reminder.frequency === 'ONCE') {
        try{
            await notificationQueue.add(
            "send-reminder",
            {
                reminderId: reminder.id,
                userId: reminder.userId,
                title: reminder.title,
                body: reminder.note,
            },
            {
                attempts: 3,
                delay: Math.max(delay, 0),
                backoff: {
                    delay: 5000,
                    type: 'exponential'
                }
            
            },
        );
        } catch(error) {
            throw new AppError("Unable to schedule reminder on redis!", 500, 'REDIS_ERROR')
        }
    }else if (reminder.frequency === 'DAILY') {
        try {
            await notificationQueue.add(
            "send-reminder",
            {
                reminderId: reminder.id,
                userId: reminder.userId,
                title: reminder.title,
                body: reminder.note,
            },
            {
                attempts: 3,
                delay: Math.max(delay, 0),
                backoff: {
                    delay: 5000,
                    type: 'exponential'
                },
                repeat: {
                    pattern: `${minute} ${hour} * * *`
                },
            },
        );
        } catch(error) {
            throw new AppError("Unable to schedule reminder on redis!", 500, 'REDIS_ERROR')
        };
    }else {
        try{
            await notificationQueue.add(
            "send-reminder",
            {
                reminderId: reminder.id,
                userId: reminder.userId,
                title: reminder.title,
                body: reminder.note,
            },
            {
                attempts: 3,
                delay: Math.max(delay, 0),
                backoff: {
                    delay: 5000,
                    type: 'exponential'
                },
                repeat: {
                    pattern: `${minute} ${hour} * * ${day}`
                },
            },
        );
        } catch(error) {
            throw new AppError("Unable to schedule reminder job on redis!", 500, 'REDIS_ERROR')
        };
    }
};

// Create reminder queue
export async function editReminder (reminder: Reminder) {
    const delay = new Date(reminder.remindAt).getTime() - Date.now();
    const time = dayjs(reminder.remindAt);
    const minute = time.minute();
    const hour = time.hour();
    const day = time.day();

    if(reminder.frequency === 'ONCE') {
        try{
            const oldJob = await notificationQueue.getJob(
                reminder.id
            );

            if(oldJob) {
                await oldJob.remove();
            };

            await notificationQueue.add(
            "send-reminder",
            {
                reminderId: reminder.id,
                userId: reminder.userId,
                title: reminder.title,
                body: reminder.note,
            },
            {
                attempts: 3,
                delay: Math.max(delay, 0),
                backoff: {
                    delay: 5000,
                    type: 'exponential'
                },
            
            },
        );
        } catch(error) {
            throw new AppError("Unable to schedule reminder on redis!", 500, 'REDIS_ERROR')
        }
    }else if (reminder.frequency === 'DAILY') {
        try {
            const oldJob = await notificationQueue.getJob(
                reminder.id
            );

            if(oldJob) {
                await oldJob.remove();
            };

            await notificationQueue.add(
            "send-reminder",
            {
                reminderId: reminder.id,
                userId: reminder.userId,
                title: reminder.title,
                body: reminder.note,
            },
            {
                attempts: 3,
                delay: Math.max(delay, 0),
                backoff: {
                    delay: 5000,
                    type: 'exponential'
                },
                repeat: {
                    pattern: `${minute} ${hour} * * *`
                },
            },
        );
        } catch(error) {
            throw new AppError("Unable to schedule reminder on redis!", 500, 'REDIS_ERROR')
        };
    }else {
        try{
            const oldJob = await notificationQueue.getJob(
                reminder.id
            );

            if(oldJob) {
                await oldJob.remove();
            };

            await notificationQueue.add(
            "send-reminder",
            {
                reminderId: reminder.id,
                userId: reminder.userId,
                title: reminder.title,
                body: reminder.note,
            },
            {
                attempts: 3,
                delay: Math.max(delay, 0),
                backoff: {
                    delay: 5000,
                    type: 'exponential'
                },
                repeat: {
                    pattern: `${minute} ${hour} * * ${day}`
                },
            },
        );
        } catch(error) {
            throw new AppError("Unable to edit reminder job on redis!", 500, 'REDIS_ERROR')
        };
    }
};

// Delete reminder queue
export async function deleteReminder (reminder: Reminder) {
    try{
        const oldJob = await notificationQueue.getJob(
            reminder.id
        );

        if(oldJob) {
            oldJob.remove();
        };
    }catch(error) {
        throw new AppError("Unable to delete reminder job on redis!", 500, 'REDIS_ERROR')
    };
};

// Start reminder jobs
export const startReminderJobs = () => {
    // Job 1: Delete except 10 most recent reminders for a user
    cron.schedule('0 6 * * *', async() => {
        const reminders = await prisma.reminder.findMany({
            where: {
                sent: false,
            },
            orderBy: {
                createdAt: 'desc',
            },
            take: 10,
        });

        await Promise.allSettled(
            reminders.map(rem =>
                prisma.reminder.deleteMany({
                    where: {
                        id: {
                            notIn: [rem.id]
                        },
                        sent: true,
                    }
                })
            )
        );

        if(reminders.length > 0) {
            await Promise.allSettled(
                reminders.map(rem => {
                    sendNotification(rem.userId, { title: rem.title, body: rem.note , url: '/notification'})
                })
            );

            // Mark reminders as sent
            await prisma.reminder.updateMany({
                where: {
                    id: {
                        in: reminders.map(r => r.id),
                    },
                },
                data: {
                    sent: true,
                },
            });

            // Delete reminders that are sent
            await prisma.reminder.deleteMany({
                where: {
                    sent: true,
                },
            });
        };
    });

    // Job 2: Sened milestone notifications
    cron.schedule('0 7 * * *', async() => {
        const streaks = await prisma.streak.findMany();

        for(const streak of streaks) {
            if(streak.isSemesterChamp === true) {
                return sendNotification(streak.userId, {
                    title: `Unlocked ${streak.currentStreak} day streak 🔥`,
                    body: 'You are a Semester Champ 🏆! Keep it going 💪',
                    url: '/dashboard',
                    }
                );
            }
            else if(streak.isQuadMonthly === true){
                return sendNotification(streak.userId, {
                    title: `Unlocked ${streak.currentStreak} day streak 🔥`,
                    body: 'You are a Monthly GOAT 🏆! Keep it going 💪',
                    url: '/dashboard',
                    }
                );
            }
            else if(streak.isTripleMonth === true){
                return sendNotification(streak.userId, {
                    title: `Unlocked ${streak.currentStreak} day streak 🔥`,
                    body: 'You are a Monthly Dominator 🏆! Keep it going 💪',
                    url: '/dashboard',
                    }
                );
            }
            else if(streak.isDoubleMonth === true){
                return sendNotification(streak.userId, {
                    title: `Unlocked ${streak.currentStreak} day streak 🔥`,
                    body: 'You are a Monthly Grinder 🏆! Keep it going 💪',
                    url: '/dashboard',
                    }
                );
            }
            else if(streak.isMonthlyLegend === true){
                return sendNotification(streak.userId, {
                    title: `Unlocked ${streak.currentStreak} day streak 🔥`,
                    body: 'You are a Monthly Legend 🏆! Keep it going 💪',
                    url: '/dashboard',
                    }
                );
            }
            else if(streak.isTriWeekly === true){
                return sendNotification(streak.userId, {
                    title: `Unlocked ${streak.currentStreak} day streak 🔥`,
                    body: 'You are a Weekly Locked-In Student 🏆! Keep it going 💪',
                    url: '/dashboard',
                    }
                );
            }
            else if(streak.isBiWeekly === true){
                return sendNotification(streak.userId, {
                    title: `Unlocked ${streak.currentStreak} day streak 🔥`,
                    body: 'You are a Weekly Scholar 🏆! Keep it going 💪',
                    url: '/dashboard',
                    }
                );
            }
            else if(streak.isWeeklyWarrior === true){
                return sendNotification(streak.userId, {
                    title: `Unlocked ${streak.currentStreak} day streak 🔥`,
                    body: 'You are a Weekly Warrior 🏆! Keep it going 💪',
                    url: '/dashboard',
                    }
                );
            }
            else if(streak.isDayTwo === true){
                return sendNotification(streak.userId, {
                    title: `Unlocked ${streak.currentStreak} day streak 🔥`,
                    body: 'You are a Daily Focused Student🏆! Keep it going 💪',
                    url: '/dashboard',
                    }
                );
            }
        };
    });

    // Job 2: Send expiry notifications for streaks not updated in 1 day
    cron.schedule('0 21 * * *', async() => {
        const oneDayAgo = dayjs().subtract(1, 'day');
        
        const streaks = await prisma.streak.findMany({
            where: {
                updatedAt: {
                    lt: oneDayAgo.toDate(),
                },
            },
        });

        streaks.forEach(async (streak) => {
            return sendNotification(streak.userId, {
                title: '⚠️ Your streak is about to expire!',
                body: 'Your 7-day streak ends at midnight! Do a quick quiz to keep it alive 🔥',
                url: '/quiz',
            });
        });
    });
    // Job 3: Send 2 day and 2 day Inacitivity notification
    cron.schedule('0 11 * * 1', async() => {
        const twoDaysAgo = dayjs().subtract(2, 'day');
        const sevenDaysAgo = dayjs().subtract(7, 'day');
        const [twoDayStreaks, sevenDayStreaks]= await prisma.$transaction([
            prisma.streak.findMany({
                where: {
                    updatedAt: {
                        lt: twoDaysAgo.toDate(),
                    },
                },
            }),
            prisma.streak.findMany({
                where: {
                    updatedAt: {
                        lt: sevenDaysAgo.toDate(),
                    },
                },
            }),
        ]);
        

        twoDayStreaks.forEach(async (streak) => {
            return sendNotification(streak.userId, {
                title: 'Hey, Remi misses you 👀 ',
                body: 'Come do a quick quiz before you forget everything',
                url: '/quiz',
            });
        });

        sevenDayStreaks.forEach(async (streak) => {
            return sendNotification(streak.userId, {
                title: 'Hey, Remi misses you 😭',
                body: 'A week without studying. Let us lock in on some study sessions',
                url: '/quiz',
            });
        });
        
    });
};