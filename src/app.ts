import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import passport from 'passport';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js'
import rankingsRoutes from './routes/rankingsRoute.js';
import quizRoutes from './routes/quizRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import settingsRoutes from './routes/settingsRoute.js';
import notificationRoutes from './routes/notificationsRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import { apiLimitter } from './middleware/rateLimiter.middleware.js';
import './config/passport.js';
import { env } from './env.js';
import { AppError } from './utils/AppError.js';
import { errorHandler } from './middleware/errorHandler.middleware.js';
import { wideLoggerMiddleware } from './middleware/wideLogger.middleware.js';
import './worker/notification.worker.js';

const app = express();

// Trust the first proxy so req.ip resolves correctly behind Cloudflare Load Balancer.
app.set('trust proxy', 1);

const corsOptions: cors.CorsOptions = {
    origin: env.FRONTEND_URL || 'https://remedy.codes',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
};
app.use(cors(corsOptions));

// bro, how did you miss this: the body parser for the Paystack webhook was mounted
// on the WHOLE '/api/v1' prefix, so it drained the request stream for every single
// JSON request in the API (login, register, quiz submissions, all of it) before
// express.json() ever got a chance to read it. That's why every POST/PATCH with a
// JSON body showed up at validation as "received undefined" — req.body was always {}.
// I've scoped it down to just the one route that actually needs the raw bytes for signature
// verification, so everything else gets parsed JSON like normal. Please be careful
// with prefix-mounted middleware near body parsers next time 🙏
app.use('/api/v1/webhooks/paystack', express.raw({ type: 'application/json' }));
// Keeping the mount for the  webhook URL in the docs so it still resolves
// without dragging the raw parser along for every other route on the way in.
app.use('/api/v1', paymentRoutes);

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(compression());
app.use(cookieParser());

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            objectSrc: ["'none'"],
            upgradeInsecureRequests: []
        }
    },
    hsts: {
        maxAge:31536000,
        includeSubDomains: true,
        preload: true
    }
}));

app.use(passport.initialize());
app.use(apiLimitter);
app.use(wideLoggerMiddleware);

// HEALTH CHECK ENDPOINT
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        date: new Date().toISOString(),
        service: 'Educational AI Quiz API'
    });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/rankings', rankingsRoutes);
app.use('/api/v1/quiz', quizRoutes);
app.use('/api/v1/profile', profileRoutes);
app.use('/api/v1/settings', settingsRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/upload', uploadRoutes);


app.all(/.*/, (req, res, next) => {
    next(new AppError(`Cannot find ${req.originalUrl} on the server!`, 404, 'PageNotFound'));
});

app.use(errorHandler);

export { app };