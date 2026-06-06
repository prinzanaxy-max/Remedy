import webPush from "../config/webPush.js";
import { prisma } from "../config/prisma.js";
import { wideLogger } from "../utils/wideLogger.js";

export const sendNotification = async(userId: string, payload: {title: string, body: string | null, url: string }) => {
    try {
    const subscriptions = await prisma.pushSubscription.findMany({
        where: {
            userId: userId
        }
    });

    const results = await Promise.allSettled(
        subscriptions.map(sub => 
            webPush.sendNotification(
                {
                endpoint: sub.endpoint,
                keys: {
                    p256dh: sub.p256dh,
                    auth: sub.auth,
                }
                },
                JSON.stringify(payload),
            )
        )
    );

    const expiredEndpoints: string[] = [];
    results.forEach((result, i) => {
        if(result.status === 'rejected' && (result.reason.statusCode === 410 || result.reason.statusCode === 404)) {
            expiredEndpoints.push(subscriptions[i]!.endpoint)
        };
    });

    if(expiredEndpoints.length > 0) {
        await prisma.pushSubscription.deleteMany({
            where: {
                endpoint: {
                    in: expiredEndpoints
                }
            }
        })
    };
    } catch (error) {
        console.error('Error sending notification:', error);
        throw error;
    }
};