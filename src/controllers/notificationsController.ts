import type { Response } from "express";
import { prisma } from "../config/prisma.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { wideLogger } from "../utils/wideLogger.js";
import { catchAsync } from "../utils/catchAsync.js";
import { AppError } from "../utils/AppError.js";
import { cacheKeys, CacheService } from "../utils/cache.js";
import { createReminder, editReminder as editReminderJob, deleteReminder as deleteReminderJob } from "../jobs/reminder.job.js";

// Create push notifications
export const createPushSubscription = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    const { subscription } = req.body;

    if(!userId) {
        wideLogger.addCtx('action', 'create_push_subscription_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    const pushSubscription = await prisma.pushSubscription.upsert({
        where: {
            endpoint: subscription.endpoint,
        },
        create: {
            userId: userId,
            endpoint: subscription.endpoint,
            p256dh: subscription.keys.p256dh,
            auth: subscription.keys.auth,
        },
        update: {
            userId: userId,
        },
    });

    const cacheKey = cacheKeys.pushSubscription(userId, pushSubscription.endpoint);
    await CacheService.set(cacheKey, pushSubscription, 86400); //24 hours
    return res.status(201).json({
        status: 'success',
        message: 'Push subscription created successfully!'
    });
});

// Set reminders
export const setReminder = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    const { title, remindAt, frequency, note } = req.body;

    if(!userId) {
        wideLogger.addCtx('action', 'set_reminder_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    if(!title || !remindAt  ) {
        wideLogger.addCtx('set_reminder', 'fail');
        throw new AppError('Please provide title and date!', 400, 'BAD_REQUEST');
    };

    if(!["ONCE", "DAILY", "WEEKLY"].includes(frequency)) {
        throw new AppError('Please provide a frequency!', 400, 'BAD_REQUEST');
    };

    const time = new Date(remindAt);
    const reminder = await prisma.reminder.create({
        data: {
            userId: userId,
            title: title,
            remindAt: time,
            frequency: frequency,
            note: note,
        },
    });

    await createReminder(reminder);

    return res.status(201).json({
        status: 'success',
        message: 'Reminder created successfully!',
        reminder: reminder,
    });
});

// Edit reminders
export const editReminder = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    const { reminderId, title, remindAt, frequency, note } = req.body;

    if(!userId) {
        wideLogger.addCtx('action', 'edit_reminder_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };


    if(!["ONCE", "DAILY", "WEEKLY"].includes(frequency)) {
        throw new AppError('Please provide a frequency!', 400, 'BAD_REQUEST');
    };

    const time = new Date(remindAt);
    const reminder = await prisma.reminder.findUnique({
        where: {
            id: reminderId,
            userId: userId,
        }
    });

    if(!reminder) {
        wideLogger.addCtx('fail', 'edit_reminder');
        throw new AppError('Reminder Not found!', 404, 'REMINDER_NOT_FOUND');
    };
    
    const updatedReminder = await prisma.reminder.update({
        where: {
            id: reminderId,
            userId: userId,
        },
        data: {
            title: title || reminder.title ,
            remindAt: remindAt || reminder.remindAt,
            frequency: frequency || reminder.frequency,
            note: note || reminder.note,
        },
    });

    await editReminderJob(updatedReminder);

    return res.status(200).json({
        status: 'success',
        message: 'Reminder updated successfully!',
        reminder: updatedReminder,
    });
});

// Delete reminders
export const deleteReminder = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    const { title } = req.body;

    if(!userId) {
        wideLogger.addCtx('action', 'delete_reminder_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    if(!title) {
        wideLogger.addCtx('fail', 'delete_reminder');
        throw new AppError('Please provide title!', 400, 'BAD_REQUEST');
    };

    const reminder = await prisma.reminder.findUnique({
        where: {
            userId: userId,
            title: title,
        },
    });

    if(!reminder) {
        wideLogger.addCtx('fail', 'delete_reminder');
        throw new AppError('Reminder Not found!', 404, 'REMINDER_NOT_FOUND');
    };
    
    await prisma.reminder.delete({
        where: {
            userId: userId,
            title: title,
        }
    });

    await deleteReminderJob(reminder);
    return res.status(200).json({
        status: 'success',
        message: 'Reminder deleted successfully!',
    });
});

// Get all reminders
export const getReminders = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;

    if(!userId) {
        wideLogger.addCtx('action', 'get_reminders_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    const reminders = await prisma.reminder.findMany({
        where: {
            userId: userId,
        },
        orderBy: {
            remindAt: 'desc'
        }
    });

    return res.status(200).json({
        status: 'success',
        message: 'Reminders retrieved successfully!',
        reminders: reminders,
    });
});