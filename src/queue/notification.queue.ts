import { Queue } from 'bullmq';
import type { ConnectionOptions } from 'bullmq';
import { redisTcp } from '../config/redisTcp.js';

export const notificationQueue = new Queue("notifications", {
    connection: redisTcp as unknown as ConnectionOptions,
});