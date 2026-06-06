import webPush from 'web-push';
import { env } from '../env.js';

webPush.setVapidDetails(
    `mailto:${env.EMAIL_FROM}`,
    env.VAPID_PUBLIC_KEY,
    env.VAPID_PRIVATE_KEY,
);

export default webPush;