import { Worker, type ConnectionOptions } from "bullmq";
import { redisTcp } from "../config/redisTcp.js";
import { prisma } from "../config/prisma.js";
import { sendNotification } from "../services/notification.service.js";

new Worker (
    "notifications",
    async(job) => {
        // Handle send-reminder jobs
        if(job.name === "send-reminder") {
            const { reminderId, userId, title, body } = job.data;

            const reminder = await prisma.reminder.findUnique({
                where: {
                    id: reminderId,
                }
            });

            if(!reminder) return;

            if(reminder.sent) return;

            await sendNotification(userId, 
                {
                    title: title,
                    body: body,
                    url: '/notification'
                }
            );
            if(reminder.frequency === 'ONCE') {
                await prisma.reminder.update({
                    where: {
                        id: reminderId,
                    },
                    data: {
                        sent: true,
                    }
                });
            };
        }
        
        // Handle send-rank-reminder jobs
        if(job.name === "send-rank-reminder") {
            const { userId, title, body } = job.data;

            await sendNotification(userId, 
                {
                    title: title,
                    body: body,
                    url: '/quiz'
                }
            );
        }
    },
    {
        connection: redisTcp  as unknown as ConnectionOptions,
    },
);