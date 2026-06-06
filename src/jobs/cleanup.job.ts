import { wideLogger } from "../utils/wideLogger.js";
import { prisma } from "../config/prisma.js";
import cron from 'node-cron';
import dayjs from 'dayjs';

export const startCleanUpJobs = () => {
    // Job 1: Cleanup user questions
    cron.schedule('0 3 * * 0', async() => {
        wideLogger.addCtx('action', 'cleanup_user_questions');
        try{
            const deleted = await prisma.userQuestion.deleteMany({
                where: {
                    isWeakPoint: false,
                },
            });
            console.log(`Cleaned up ${deleted.count} user question records!`);
        }catch(error) {
            console.log('User questions cleanup failed :', error)
        };
    });

    // Job 2: Clean up quiz sessions leaving 10 most recent sessions
    cron.schedule('0 4 * * 0', async() => {
        wideLogger.addCtx('action', 'cleanup_quiz_sesssions');
        try{
            await prisma.$executeRaw`
                DELETE FROM "Quiz Sessions"
                WHERE id NOT IN (
                    SELECT id FROM (
                        SELECT id,
                            ROW_NUMBER() OVER (
                                PARTITION BY "userId"
                                ORDER BY "createdAt" DESC
                            ) as rn
                        FROM "Quiz Sessions"
                    ) ranked
                    WHERE rn <= 10
                )
            `;
            console.log(`Cleaned up quiz sessions completed!`);
        }catch(error) {
            console.log('Quiz sessions cleanup failed :', error);
        };
    });

    // Job 3: Delete activity older than 30 days
    cron.schedule('0 5 * * 0', async () => {
        const cutoff = dayjs.utc().subtract(35, 'day').toDate();
  
        await prisma.studyActivity.deleteMany({
            where: { 
                date: { 
                    lt: cutoff 
                },
            },
        });
    });
    console.log('Cleanup cron jobs started');
};