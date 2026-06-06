import crypto from 'crypto';
import { env } from '../env.js';

interface TurnstileResult {
    success: boolean;
    hostname?: string;
    challenge_ts?: string;
    'error-codes'?: string[];
    error?: string;
}

const SECRET_KEY = env.TURNSTILE_SECRET_KEY;

export async function validateTurnstile(token: string, remoteip: string, maxRetries = 3) {

    if(!token || typeof token !== 'string') {
        return { success: false, error: 'Invalid token format' };
    }

    if(token.length > 2048) {
        return { success: false, error: 'Token too long' };
    }

    const idempotencyKey = crypto.randomUUID();

    for(let attempt = 1; attempt <= maxRetries; attempt++) {
        // Timeout controller
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        try {
            const formData = new FormData();
            formData.append('secret', SECRET_KEY);
            formData.append('response', token);
            formData.append('remoteip', remoteip);
            formData.append('idempotency_key', idempotencyKey);

            const response = await fetch(
                'https://challenges.cloudflare.com/turnstile/v0/siteverify',
                { 
                    method: 'POST', 
                    body: formData,
                    signal: controller.signal  // ← timeout
                }
            );

            const result = await response.json() as TurnstileResult;

            // Hostname verification

            const expectedHostname = env.APP_STAGE === 'production' 
                ? env.HOST_NAME 
                : 'remedy.codes';

            if(result.success && result.hostname !== expectedHostname) {
                return { success: false, error: 'Hostname mismatch' };
            };

            if(response.ok) return result;
            if(attempt === maxRetries) return result;

            await new Promise(resolve =>
                setTimeout(resolve, Math.pow(2, attempt) * 1000)
            );

        } catch(error: any) {
            if(error.name === 'AbortError') {
                return { success: false, error: 'Validation timeout' };
            }
            if(attempt === maxRetries) {
                return { success: false, 'error-codes': ['internal-error'] };
            }
        } finally {
            clearTimeout(timeoutId); // ← always clean up timeout
        }
    }
}