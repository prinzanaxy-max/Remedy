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

app.use('/api/v1', express.raw({ type: 'application/json' }), paymentRoutes);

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


app.all(/.*/, (req, res, next) => {
    next(new AppError(`Cannot find ${req.originalUrl} on the server!`, 404, 'PageNotFound'));
});

app.use(errorHandler);

export { app };