# 📚 Remedy - Educational Quiz Backend API

> **Learn Smarter and Not Just Harder**

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-green?logo=node.js)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0%2B-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Express.js](https://img.shields.io/badge/Express.js-5.0%2B-yellow?logo=express)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-316192?logo=postgresql)](https://neon.tech/)
[![Prisma](https://img.shields.io/badge/Prisma-7.0%2B-2D3748?logo=prisma)](https://www.prisma.io/)
[![Docker](https://img.shields.io/badge/Docker-Multi--Stage-2496ED?logo=docker)](https://www.docker.com/)
[![Railway](https://img.shields.io/badge/Railway-Deployed-0B0D0E?logo=railway)](https://railway.app/)

Remedy is a production-ready REST API backend for an educational quiz platform built with Node.js, TypeScript, and Express. Designed for students at KNUST, the platform delivers intelligent quiz-based learning with comprehensive progress tracking, leaderboards, and streak-based gamification.

**Live API:** [https://api.remedy.codes](https://api.remedy.codes)

## 🎯 Core Features

- 🔐 **Dual Authentication** – JWT access/refresh tokens + Google OAuth via Passport.js  
- 🎓 **Quiz Engine** – Session-based quiz delivery with accuracy tracking and weak point identification  
- 📊 **Dashboard Stats** – Overall accuracy, rank scoring, and performance analytics  
- 🔥 **Streak System** – Consecutive-day tracking with 9 achievement milestones (2 days → 180 days)  
- 🏆 **Leaderboards** – Multi-level rankings (college, faculty, program, course)  
- � **Push Notifications** – Web push notification subscriptions and reminder management  
- ⚙️ **User Settings** – Profile management, password changes, and account deletion  
- 💾 **Redis Caching** – TTL-based cache layer with pattern invalidation and silent fallback  
- 💳 **Einstein Premium** – Paystack subscriptions (GH¢20/month) with webhook-driven premium activation  
- 📧 **Email Service** – Account verification, password reset, welcome, and Paystack payment event emails via Resend  
- 📁 **File Storage** – Profile picture uploads to Cloudflare R2 with deletion support  
- 🛡️ **Production Security** – Helmet CSP/HSTS, CORS, rate limiting, Turnstile bot protection, input validation  
- 📝 **Event Logging** – Structured wide event logging via AsyncLocalStorage for observability  
- 🐳 **Containerized** – Multi-stage Docker build optimized for production  
- **37 API Endpoints** – Fully documented API with Auth, Dashboard, Quiz, Rankings, Profile, Settings, Payments, Paystack Webhook, and Notifications  

## 🏗️ Architecture Overview

### Middleware Stack
- **Express Core**: JSON parsing, URL encoding, compression, cookie handling
- **Security**: Helmet (CSP, HSTS), CORS with credential support
- **Authentication**: Passport.js (Google OAuth), JWT verification via Bearer tokens
- **Rate Limiting**: Express-rate-limit with Redis backend (3 tiers: API, Auth, Password reset)
- **Logging**: AsyncLocalStorage-based wide event logging with trace IDs and structured context
- **Error Handling**: Global error handler with AppError custom class and Prisma error mapping

### Service Architecture
- **CacheService**: Redis key-value store with TTL, pattern-based invalidation, graceful fallback
- **EmailService**: Resend integration for transactional emails (OTP, password reset, welcome, Paystack payment events)
- **PaymentService**: Paystack checkout initialization, payment verification, and subscription cancellation
- **JWT Utils**: HS256 signing/verification with configurable token expiration
- **Password Utils**: bcrypt hashing (configurable rounds, default 12) and comparison
- **Validation**: Zod schemas for request bodies with descriptive error messages

### Data Flow
1. Request → Middleware pipeline (auth, validation, logging)
2. Controller → Business logic (database queries, external services)
3. Response → Structured JSON with error handling and logging context
4. Graceful shutdown → Prisma disconnect, Redis quit on SIGTERM/SIGINT

## 📋 Tech Stack

| Category | Technology | Version |
|----------|-----------|---------|
| **Runtime** | Node.js | 20+ |
| **Language** | TypeScript | 5.9+ |
| **Framework** | Express.js | 5.2+ |
| **Database** | PostgreSQL (Neon) | via Prisma 7.8+ |
| **ORM** | Prisma | 7.8+ |
| **DB Adapter** | Neon Serverless | @prisma/adapter-neon |
| **Cache/Rate Limit** | Redis | 5.11+ (Upstash) |
| **Authentication** | JWT (jose) | 6.2+; OAuth via Passport.js |
| **Password** | bcrypt | 6.0+ |
| **Email** | Resend | 6.10+ |
| **File Storage** | Cloudflare R2 | AWS S3-compatible |
| **Bot Protection** | Cloudflare Turnstile | – |
| **Logging** | Pino | 10.3+ |
| **Containerization** | Docker | multi-stage, node:20-alpine |
| **Deployment** | Railway | SSL + auto-deploy from dev branch |

## 🎓 Faculty & Programs

Remedy supports three main academic faculties with their respective degree programs:

### School of Business
| Degree | Program Name |
|--------|-------------|
| BSc | Accounting Banking and Finance |
| BSc | Human Resource Management |
| BSc | Marketing and International Business |
| BSc | Hospitality and Tourism Management |
| BSc | Logistics and Supply Chain Management/Business Information Technology |

### Faculty of Law
| Degree | Program Name |
|--------|-------------|
| LLB | Law |

### Faculty of Social Sciences
| Degree | Program Name |
|--------|-------------|
| BA | Economics |
| BA | English |
| BA | Sociology |
| BA | Geography & Rural Development |
| BA | History |
| BA | Political Studies |
| BA | Linguistics |
| BA | Modern Languages (French) |
| BA | Modern Languages (Akan) |
| BA | Media and Communication Studies |
| BA | Social Work |
| BA | Religious Studies |

## 📚 Social Sciences Courses

The platform provides comprehensive course content for Faculty of Social Sciences students. Core Level 100 courses include:

| Course Code | Course Name |
|------------|-------------|
| AFS 171 | Legal Systems Of Ghana |
| CSM 183 | Introduction to Computers I |
| ENGL 157 | Communication Skills I |
| GEOG 151 | Introduction to Physical Environmental Systems |
| GEOG 153 | Introduction to Human Geography I |
| GEOG 155 | Development Of Geographic Thought I |
| POL 151 | Introduction to Political Studies I |
| POL 155 | Introduction to Political Theory |
| STAT 153 | Statistical Methods I |

## 📁 Project Structure

```
remedy-v1/
├── src/
│   ├── app.ts                          # Express app setup (middleware, routes, error handler)
│   ├── server.ts                       # Server initialization, graceful shutdown
│   ├── env.ts                          # Environment validation (Zod) + APP_STAGE logic
│   ├── config/
│   │   ├── passport.ts                 # Google OAuth strategy setup
│   │   ├── prisma.ts                   # Prisma client with Neon adapter
│   │   └── redis.ts                    # Redis client initialization
│   ├── controllers/
│   │   ├── authController.ts           # Register, login, OAuth, profile, password reset
│   │   ├── dashboardController.ts      # Stats, streak endpoints
│   │   ├── quizController.ts           # Quiz accuracy tracking
│   │   ├── rankingsController.ts       # Leaderboard queries (college/faculty/program/course)
│   │   ├── profileController.ts        # Study activity, course progress, weak points, recent quizzes
│   │   ├── settingsController.ts       # Profile editing, password change, account deletion
│   │   ├── paymentController.ts        # Initialize payment, verify, cancel subscription
│   │   └── notificationsController.ts  # Push subscriptions, reminder management
│   ├── middleware/
│   │   ├── auth.middleware.ts          # JWT verification from Authorization header
│   │   ├── errorHandler.middleware.ts  # Global error handling + Prisma error mapping
│   │   ├── rateLimiter.middleware.ts   # Redis-backed rate limiters (API, Auth, Password)
│   │   ├── validation.middleware.ts    # Zod body/query validation
│   │   └── wideLogger.middleware.ts    # AsyncLocalStorage request context + tracing
│   ├── routes/
│   │   ├── authRoutes.ts               # /api/v1/auth/* endpoints
│   │   ├── dashboardRoutes.ts          # /api/v1/dashboard/* endpoints
│   │   ├── quizRoutes.ts               # /api/v1/quiz/* endpoints
│   │   ├── rankingsRoute.ts            # /api/v1/rankings/* endpoints
│   │   ├── profileRoutes.ts            # /api/v1/profile/* endpoints
│   │   ├── settingsRoute.ts            # /api/v1/settings/* endpoints
│   │   ├── paymentRoutes.ts            # /api/v1/payments/* + /api/v1/webhooks/paystack
│   │   └── notificationsRoutes.ts      # /api/v1/notifications/* endpoints
│   ├── jobs/
│   │   ├── cleanup.job.ts              # Background job for cleanup tasks
│   │   └── reminder.job.ts             # Reminder scheduling and execution
│   ├── queue/
│   │   └── notification.queue.ts       # Notification job queue management
│   ├── worker/
│   │   └── notification.worker.ts      # Background worker for processing notifications
│   ├── schema/
│   │   └── auth.schema.ts              # Zod validation schemas for auth endpoints
│   ├── services/
│   │   ├── email.service.ts            # Resend email integration (OTP, password reset, welcome, payments)
│   │   └── payment.service.ts          # Paystack API integration
│   ├── template/
│   │   ├── verifyEmailOTPTemplate.ts   # OTP verification email HTML
│   │   ├── passwordReset.ts            # Password reset email HTML
│   │   ├── welcomeEmailTemplate.ts     # Welcome email HTML
│   │   ├── paymentEmailLayout.ts       # Shared layout for payment emails
│   │   └── paymentEmails.ts            # Paystack event email templates (7 events)
│   ├── webhooks/
│   │   └── paystack.webhooks.ts        # Paystack webhook handler + payment emails
│   ├── types/
│   │   ├── custom-env.d.ts             # Custom environment type definitions
│   │   └── express.d.ts                # Express request augmentation (AuthenticatedRequest)
│   └── utils/
│       ├── AppError.ts                 # Custom error class with statusCode and code
│       ├── cache.ts                    # CacheService with TTL, pattern invalidation
│       ├── catchAsync.ts               # Async error wrapper for controllers
│       ├── jwt.ts                      # Token generation/verification (access + refresh)
│       ├── logger.ts                   # Pino logger instance
│       ├── otp.ts                      # OTP generation
│       ├── password.ts                 # Password hashing/comparison
│       ├── turnstile.ts                # Turnstile validation
│       └── wideLogger.ts               # AsyncLocalStorage structured logging utility
├── prisma/
│   ├── schema.prisma                   # Database schema (User, Faculty, Program, Course, etc.)
│   ├── migrations/
│   │   └── 20260326012703_user_and_photo_model/  # Migration history
│   ├── seed.ts                         # Primary seeding script
│   ├── seedCourses.ts                  # Course data import
│   ├── seedFaculties.ts                # Faculty data import
│   ├── seedPrograms.ts                 # Program data import
│   ├── seedQuestions.ts                # Question data import
│   └── data/
│       └── semester 1,2/               # Course question JSON files
├── Dockerfile                          # Multi-stage production build
├── .dockerignore                       # Docker build exclusions
├── tsconfig.json                       # TypeScript strict mode configuration
├── package.json                        # Dependencies, scripts, metadata
├── prisma.config.ts                    # (if present) Prisma configuration
└── README.md                           # This file
```

## 🚀 Getting Started

### Prerequisites

- **Node.js** 20.0+
- **npm** 9.0+ (or Yarn/pnpm)
- **PostgreSQL** or Neon account (for database)
- **Redis** instance (local or Upstash cloud)
- **Google OAuth credentials** (client ID, secret, callback URL)
- **Resend API key** (for transactional emails)
- **Paystack secret key** (for Einstein premium payments and webhooks)
- **Cloudflare R2 credentials** (for file uploads)

### Local Development Setup

1. **Clone and install**
   ```bash
   git clone https://github.com/Remedy-Hq/Remedy-Backend.git
   cd Remedy-V1
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   Fill in all required variables (see [Environment Variables](#environment-variables) table below)

3. **Setup database**
   ```bash
   # Generate Prisma client
   npx prisma generate

   # Run all pending migrations
   npx prisma migrate deploy

   # Seed database with faculties, programs, courses, questions (optional)
   npx prisma db seed
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```
   Server runs on `http://localhost:3000` (configurable via `PORT` env var)

5. **Verify setup**
   ```bash
   curl http://localhost:3000/health
   ```
   Expected response:
   ```json
   {
     "status": "OK",
     "date": "2026-05-11T10:30:00.000Z",
     "service": "Educational AI Quiz API"
   }
   ```

### Available Scripts

```bash
# Development
npm run dev                 # Start dev server with hot reload (tsx + nodemon)
npm run typecheck          # Type-check without building

# Building
npm run build              # Compile TypeScript → JavaScript (dist/)

# Production
npm start                  # Run compiled dist/server.js

# Database
npm run p:gen              # Generate Prisma client
npm run p:push             # Push schema to dev database without migration
npm run p:mig              # Create and run new migration (dev)
npm run p:mig:prod         # Run pending migrations (production)
npm run p:studio           # Open Prisma Studio GUI
npm run p:seed             # Run seed script
npm run p:format           # Format schema.prisma

# Testing
npm run test               # Run Vitest
npm run test:watch        # Run tests in watch mode
```

## 🐳 Docker Local Testing

Build and test the container locally before deployment:

```bash
# Build multi-stage Docker image
docker build -t remedy-api:latest .

# Run container (maps to port 3000 for local testing)
docker run -p 3000:8080 --env-file .env remedy-api:latest

# Health check
curl http://localhost:3000/health
```

The container:
- **Stage 1**: Installs all dependencies, runs `npx prisma generate`, compiles TypeScript
- **Stage 2**: Installs production dependencies only, generates Prisma client again, copies compiled `dist/`
- **Internal port**: 8080 (exposed in Dockerfile)
- **Local mapping**: Port 3000 → Container 8080
- **Startup**: `node dist/server.js` (Prisma migrations run via Railway command, not in Dockerfile)

## 🚢 Deployment

### Railway Setup

The backend is deployed on **Railway** at **[https://api.remedy.codes](https://api.remedy.codes)** and auto-deploys from the `dev` branch.

#### Railway Configuration

- **Build Command**: `npm run build`
- **Start Command**: `npx prisma migrate deploy && node dist/server.js`
  - Runs all pending migrations before starting the server
  - Ensures database schema is current with each deployment
- **Port**: 8080 (internal; Railway handles external routing)
- **SSL/TLS**: Automatic via Railway's reverse proxy
- **Domain**: `api.remedy.codes` mapped via Railway's public domain feature

#### Environment Variables on Railway

In production, **Railway injects all environment variables directly into `process.env`** — no `.env` file is used. Configure all variables in Railway's dashboard:

```
APP_STAGE=production
NODE_ENV=production
PORT=8080
DATABASE_URL=postgresql://neon_user:password@...
REDIS_URL=rediss://upstash_user:password@...
ACCESS_TOKEN_SECRET=<min 32 chars>
REFRESH_TOKEN_SECRET=<min 32 chars>
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
...
```

#### Deployment Workflow

1. **Commit to dev branch** on GitHub
2. **Railway webhook** triggers build (detects Dockerfile)
3. **Docker build** runs (two stages, ~5-10 minutes)
4. **Migrations execute** (Stage 2 start command: `npx prisma migrate deploy`)
5. **Server boots** on port 8080
6. **Railway reverse proxy** routes traffic → `api.remedy.codes` with SSL

#### Health Checks

Railway monitors the `/health` endpoint (default interval). If it fails:
- **Automatic rollback** to previous deployment
- **Alert notifications** sent
- **Server restarts** automatically

### Local Production Simulation

To test the production build locally:

```bash
# Build with production optimization
npm run build

# Start with production environment
APP_STAGE=production NODE_ENV=production npm start
```

## 🌍 Environment Variables

All environment variables are validated on startup using Zod with descriptive error messages. The `.env` file is only loaded when `APP_STAGE` is `dev` or `test`. In production (Railway), all variables are injected directly into `process.env`.

### Complete Environment Variables Reference

| Variable | Type | Required | Description | Example |
|----------|------|----------|-------------|---------|
| **App Settings** | | | | |
| `APP_STAGE` | `'dev' \| 'test' \| 'production'` | ✅ | Deployment stage (controls .env loading) | `production` |
| `NODE_ENV` | `'development' \| 'testing' \| 'production'` | ✅ | Node environment | `production` |
| `PORT` | Number | ❌ | Server port (default: 3000) | `8080` |
| `HOST_NAME` | String | ✅ | Server hostname for logging/tracing | `api.remedy.codes` |
| `FRONTEND_URL` | String | ✅ | Frontend origin for CORS + email links | `https://remedy.codes` |
| **Database** | | | | |
| `DATABASE_URL` | String (PostgreSQL URI) | ✅ | Neon PostgreSQL connection string | `postgresql://user:pass@...` |
| **Cache & Rate Limiting** | | | | |
| `REDIS_URL` | String (Redis URI) | ✅ | Upstash Redis connection (rediss:// for TLS) | `rediss://user:pass@...` |
| `REDIS_TCP_URL` | String (Redis URI) | ✅ | Redis TCP connection for BullMQ workers | `rediss://user:pass@...` |
| **Authentication** | | | | |
| `ACCESS_TOKEN_SECRET` | String (min 32 chars) | ✅ | HS256 secret for access token signing | `<strong-random-32+ chars>` |
| `REFRESH_TOKEN_SECRET` | String (min 32 chars) | ✅ | HS256 secret for refresh token signing | `<strong-random-32+ chars>` |
| `ACCESS_TOKEN_EXPIRES_IN` | String (duration) | ❌ | Access token TTL (default: `15m`) | `15m` |
| `REFRESH_TOKEN_EXPIRES_IN` | String (duration) | ❌ | Refresh token TTL (default: `7d`) | `7d` |
| `BCRYPT_ROUNDS` | Number (10-20) | ❌ | Password hashing rounds (default: 12) | `12` |
| **Google OAuth** | | | | |
| `GOOGLE_CLIENT_ID` | String | ✅ | OAuth client ID from Google Cloud Console | `1234567890-abc...` |
| `GOOGLE_CLIENT_SECRET` | String | ✅ | OAuth client secret | `GOCSPX-...` |
| `GOOGLE_CALLBACK_URL` | String (URL) | ✅ | OAuth callback URL (must match GCP config) | `https://api.remedy.codes/api/v1/auth/google/callback` |
| **Email Service** | | | | |
| `RESEND_API_KEY` | String | ✅ | Resend transactional email API key | `re_...` |
| `EMAIL_FROM` | String (email) | ✅ | Sender email address (must be verified in Resend) | `noreply@remedy.codes` |
| **Payments (Paystack)** | | | | |
| `PAYSTACK_SECRET_KEY` | String | ✅ | Paystack secret key for API calls and webhook signature verification | `sk_live_...` or `sk_test_...` |
| `SUBSCRIPTION_AMOUNT_KOBO` | String | ✅ | Einstein plan price in kobo/pesewas (2000 = GH¢20) | `2000` |
| **File Storage** | | | | |
| `CLOUDFLARE_R2_ACCESS_KEY_ID` | String | ✅ | Cloudflare R2 access key | `...` |
| `CLOUDFLARE_R2_SECRET_ACCESS_KEY` | String | ✅ | Cloudflare R2 secret key | `...` |
| `CLOUDFLARE_R2_ENDPOINT` | String (URL) | ✅ | R2 endpoint URL (S3-compatible) | `https://...r2.cloudflarestorage.com` |
| `CLOUDFLARE_R2_BUCKET_NAME` | String | ✅ | R2 bucket name | `remedy-uploads` |
| `CLOUDFLARE_R2_PUBLIC_URL` | String (URL) | ✅ | Public CDN URL for uploaded files | `https://cdn.remedy.codes` |
| **Bot Protection** | | | | |
| `TURNSTILE_SITE_KEY` | String | ✅ | Cloudflare Turnstile site key (frontend) | `...` |
| `TURNSTILE_SECRET_KEY` | String | ✅ | Cloudflare Turnstile secret key (backend) | `...` |
| **Metadata** | | | | |
| `NPM_PACKAGE_VERSION` | String | ❌ | Package version (auto-set by npm) | `1.0.0` |

### Sample .env File

```env
# App Stage & Environment
APP_STAGE=dev
NODE_ENV=development
PORT=3000
HOST_NAME=localhost
FRONTEND_URL=http://localhost:5173

# Database (Neon PostgreSQL)
DATABASE_URL=postgresql://user:password@ep-xxxx.neon.tech/remedy_dev?sslmode=require

# Redis (Upstash)
REDIS_URL=redis://localhost:6379
# Or with TLS: rediss://user:password@xxxx.upstash.io:38XXX

# JWT Tokens
ACCESS_TOKEN_SECRET=your_strong_random_32_plus_char_secret_here_1234567890123456789
REFRESH_TOKEN_SECRET=your_other_strong_random_32_plus_char_secret_here_abcdefghijklmno
ACCESS_TOKEN_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=7d
BCRYPT_ROUNDS=12

# Google OAuth
GOOGLE_CLIENT_ID=1234567890-abcdefg.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxxxxx
GOOGLE_CALLBACK_URL=http://localhost:3000/api/v1/auth/google/callback

# Email (Resend)
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxx
EMAIL_FROM=noreply@remedy.codes

# Cloudflare R2
CLOUDFLARE_R2_ACCESS_KEY_ID=your_r2_access_key
CLOUDFLARE_R2_SECRET_ACCESS_KEY=your_r2_secret_key
CLOUDFLARE_R2_ENDPOINT=https://xxxx.r2.cloudflarestorage.com
CLOUDFLARE_R2_BUCKET_NAME=remedy-uploads
CLOUDFLARE_R2_PUBLIC_URL=https://cdn.remedy.codes

# Turnstile
TURNSTILE_SITE_KEY=your_turnstile_site_key
TURNSTILE_SECRET_KEY=your_turnstile_secret_key

# Paystack (Einstein Premium — GH¢20/month)
PAYSTACK_SECRET_KEY=sk_test_xxxxxxxxxxxxxxxxxxxx
SUBSCRIPTION_AMOUNT_KOBO=2000
```

## 🗄️ Database Schema

The database uses **PostgreSQL (Neon)** with **Prisma ORM** and the **Neon serverless adapter** for optimized connection pooling.

### Strategic Indexes

Indexes are added for:
- **Leaderboard queries**: `User(college, rankScore)`, `Streak(currentStreak)`
- **Quiz generation**: `Question(courseId, correctAnswer)`, `Course(facultyId, level, semester)`
- **Weak point tracking**: `UserQuestion(userId, isWeakPoint)`
- **Dashboard stats**: `QuizSession(userId, completedAt)`

### Migrations

Migrations are versioned in `prisma/migrations/`. Current migration:
- `20260326012703_user_and_photo_model/` – User model with OAuth fields, Streak model, indexes

To create new migrations:
```bash
# Dev environment (creates migration + applies)
npx prisma migrate dev --name your_migration_name

# Production (applies existing migrations)
npx prisma migrate deploy
```

### Schema Model Documentation

#### **Enums**

**LoginProvider**
- `EMAIL` - User registered with email/password
- `GOOGLE` - User registered via Google OAuth

**Mode**
- `FLOW` - Practice mode (learning/revision)
- `EXAM` - Test mode (With a clock timer handled by the frontend)

#### **User Model** - Stores user account & profile data

- `id` - Unique identifier (UUID)
- `email` - Login email (unique)
- `password` - Hashed password
- `fullName` - User's full name
- `college` - Default college name, all users from same college
- `facultyId` - Links to Faculty (FK)
- `programId` - Links to Program/Degree (FK)
- `level` - Academic level (e.g., Level 100)
- `semester` - Current semester (e.g., Semester 1)
- `isProfileComplete` - Tracks if user completed profile setup
- `googleId` - Google account ID for OAuth login
- `loginProvider` - Which auth method they used (EMAIL or GOOGLE)
- `isVerified` - Email verification status
- `verifyToken` - Token for email verification
- `verifyTokenExpires` - Expiry time for verification token
- `resetToken` - Token for password reset
- `resetTokenExpires` - Password reset token expiry
- `refreshToken` - JWT refresh token for session
- `refreshTokenExpires` - Refresh token expiry
- `isPremium` - Subscription status
- `premiumSince` - When premium subscription started
- `premiumExpiry` - When premium subscription expires
- `lastLogin` - Last login timestamp
- `rankScore` - Total XP/points for rankings across all courses(Sum of all xpEarned)
- `userQuestions[]` - Reference to user's questions attempted
- `userCourses[]` - Enrolled courses
- `quizSession[]` - Quiz attempt history
- `streaks` - Streak tracking

#### **Faculty Model** - Represents academic faculty/college

- `id` - Unique identifier (UUID)
- `name` - Faculty name (e.g., "Faculty of Science")
- `program[]` - Programs/degrees under this faculty
- `user[]` - Users in this faculty
- `courses[]` - Courses offered by this faculty
- `userCourses[]` - User enrollments in these courses
- `createdAt` - When faculty was created
- `updatedAt` - Last update timestamp

#### **Program Model** - Represents degree programs (e.g., BSc Computer Science)

- `id` - Unique identifier (UUID)
- `name` - Program name (e.g., "BSc Computer Science")
- `degree` - Degree type
- `facultyId` - Links to Faculty (FK)
- `user[]` - Students in this program
- `userCourses[]` - User enrollments in this program's courses
- `createdAt` - When program was created
- `updatedAt` - Last update timestamp

#### **Question Model** - Stores quiz/exam questions

- `id` - Unique identifier (UUID)
- `courseId` - Links to Course (FK)
- `courseCode` - Course code (e.g., "AFS161")
- `courseName` - Course name
- `question` - The actual question text (unique)
- `options[]` - Array of answer choices
- `correctAnswer` - The correct option
- `correctExplanation` - Why this answer is correct
- `explanationOne` - Optional explanation for wrong answer 1
- `explanationTwo` - Optional explanation for wrong answer 2
- `explanationThree` - Optional explanation for wrong answer 3
- `userQuestion[]` - Links to user attempts on this question

#### **UserQuestion Model** - Tracks user performance on individual questions

- `id` - Unique identifier (UUID)
- `userId` - Links to User (FK)
- `questionId` - Links to Question (FK)
- `isWeakPoint` - Flagged as difficult for this user
- `consecutiveCorrect` - How many times answered correctly in a row(Needed to set isWeakpoint to false if user get same questions correct 3)
- `lastAttempted` - When user last attempted this question
- `user` - Reference to User
- `question` - Reference to Question

#### **Course Model** - Represents courses/subjects

- `id` - Unique identifier (UUID)
- `courseCode` - Unique course code (e.g., "AFS161")
- `courseName` - Course name
- `facultyId` - Links to Faculty (FK)
- `level` - Academic level (e.g., "Level 100")
- `semester` - Which semester (e.g., "Semester 1")
- `faculty` - Reference to Faculty
- `questions[]` - All questions in this course
- `userCourses[]` - Student enrollments
- `quizSessions[]` - Quiz attempts in this course
- `createdAt` - When created
- `updatedAt` - Last update

#### **UserCourse Model** - Represents student enrollment & course progress

- `id` - Unique identifier (UUID)
- `userId` - Links to User (FK)
- `courseId` - Links to Course (FK)
- `facultyId` - Links to Faculty (FK)
- `programId` - Links to Program (FK)
- `correctQuestions` Number of all correct questions in the course
- `xpEarned` - Total XP/points earned in this course ((totalQuestions * 0.6) + (accuracy * 0.4);)
- `totalQuestions` - Total questions attempted in this course
- `quizCount` - Number of quiz attempts
- `sumAccuracy` - Sum of all accuracy scores (used to calculate average)
- `enrolledAt` - When enrolled
- `lastAttempted` - Last quiz attempt timestamp
- `user` - Reference to User
- `program` - Reference to Program
- `faculty` - Reference to Faculty
- `course` - Reference to Course

#### **QuizSession Model** - Records individual quiz/exam attempts

- `id` - Unique identifier (UUID)
- `userId` - Links to User (FK)
- `courseId` - Links to Course (FK)
- `mode` - Quiz mode (FLOW or EXAM)
- `questionsAnswered` - Total questions in this session
- `correctQuestions` - How many answered correctly
- `score` - Final score
- `createdAt` - When quiz started
- `completedAt` - When quiz finished (null if incomplete)
- `user` - Reference to User
- `course` - Reference to Course

#### **Streak Model** - Tracks user daily activity streaks & milestones

- `id` - Unique identifier (UUID)
- `userId` - Links to User (FK, unique)
- `currentStreak` - How many consecutive days active
- `longestStreak` - Highest streak ever achieved
- `lastActiveDate` - Last day user was active
- `isDayTwo` through `isSemesterChamp` - Boolean flags marking milestone achievements (2 days, 7 days, 14 days, etc.)
- `user` - Reference to User

#### **Transaction Model** - Paystack payment records

- `id` - Unique identifier (UUID)
- `userId` - Links to User (FK)
- `reference` - Paystack transaction reference (unique)
- `amount` - Amount in kobo/pesewas
- `status` - `pending`, `success`, or `failed`
- `createdAt` - When the transaction was created

#### **Subscription Model** - Paystack recurring subscription

- `id` - Unique identifier (UUID)
- `userId` - Links to User (FK, unique)
- `paystackSubCode` - Paystack subscription code
- `paystackEmailToken` - Paystack email token (required for disable)
- `status` - `active`, `cancelled`, or `non_renewing`
- `createdAt` / `updatedAt` - Timestamps

## 📡 API Endpoints

Base URL: `https://api.remedy.codes/api/v1`  
Authentication: Bearer token in `Authorization` header (except register, login, forgot-password)

### Health Check

```http
GET /health
```
Response:
```json
{
  "status": "OK",
  "date": "2026-05-11T10:30:00.000Z",
  "service": "Educational AI Quiz API"
}
```

### Authentication Routes (`/api/v1/auth`)

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/register` | POST | ❌ | Register with email/password + Turnstile bot check (web only) |
| `/login` | POST | ❌ | Login with email/password |
| `/me` | GET | ✅ | Get current user profile |
| `/refresh` | POST | ❌ | Refresh access token (accepts token from body or cookies) |
| `/logout` | POST | ✅ | Logout user (clear tokens) |
| `/register/complete-profile` | POST | ✅ | Complete user profile (faculty, program, level, semester) |
| `/enroll-social-sciences` | POST | ✅ | Enroll in selected courses from a faculty (for Faculty of Social Sciences) |
| `/verify-email` | POST | ❌ | Verify email with OTP |
| `/resend-verification` | POST | ✅ | Resend OTP to email |
| `/forgot-password` | POST | ❌ | Request password reset link |
| `/reset-password` | POST | ❌ | Reset password with token |
| `/google` | GET | ❌ | Initiate Google OAuth flow |
| `/google/callback` | GET | – | OAuth callback (handled by Passport.js) |

**Request Body Examples:**

Register:
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "turnstileToken": "..." // Only required if x-client-platform: web header
}
```

Login:
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

Refresh Token (via body):
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

Alternatively, send via HTTP cookie:
```
Cookie: refreshToken=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Refresh Token Response (200):
```json
{
  "status": "success",
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

Complete Profile:
```json
{
  "fullName": "John Doe",
  "college": "College Of Humanities and Social Sciences",
  "facultyId": "fac-uuid",
  "programId": "prog-uuid",
  "level": "Level 100",
  "semester": "Semester 1"
}
```

Enroll in Social Sciences Courses:
```json
{
  "selectedCourses": ["COURSE101", "COURSE102", "COURSE103"]
}
```
Response:
```json
{
  "message": "Successfully enrolled in 3 course(s)!",
  "enrolledCourses": [
    {
      "id": "course-uuid",
      "courseCode": "COURSE101",
      "courseName": "Introduction to Course"
    },
    {
      "id": "course-uuid",
      "courseCode": "COURSE102",
      "courseName": "Advanced Course"
    },
    {
      "id": "course-uuid",
      "courseCode": "COURSE103",
      "courseName": "Course Seminar"
    }
  ]
}
```

### Dashboard Routes (`/api/v1/dashboard`)

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/stats` | GET | ✅ | Get overall XP earned, total questions attempted, and average accuracy across all courses |
| `/streak` | GET | ✅ | Get current/longest streak, last active date, and 9 milestone achievement flags |

**Response Examples:**

Stats (with caching at 600s):
```json
{
  "status": "success",
  "xpEarned": 245.8,
  "questionsAttempted": 150,
  "accuracy": 82.3
}
```

Streak (with caching at 600s):
```json
{
  "status": "success",
  "message": "Streak already updated today", // or "No streak started!" or "Streak reset — missed a day"
  "streak": {
    "id": "streak-uuid",
    "userId": "user-uuid",
    "currentStreak": 7,
    "longestStreak": 14,
    "lastActiveDate": "2026-05-14T00:00:00.000Z",
    "isDayTwo": true,
    "isWeeklyWarrior": true,
    "isBiWeekly": false,
    "isTriWeekly": false,
    "isMonthlyLegend": false,
    "isDoubleMonth": false,
    "isTripleMonth": false,
    "isQuadMonthly": false,
    "isSemesterChamp": false
  }
}
```

**Streak Logic:**
- **First visit**: Creates new streak with `currentStreak: 1`
- **Same day**: Returns existing streak (no increment)
- **Next consecutive day**: Increments streak, updates milestones
- **Missed day (2+ days)**: Resets to `currentStreak: 1`, updates milestones
- **Milestones unlocked at**: 2, 7, 14, 21, 30, 60, 90, 120, 180 days

### Quiz Routes (`/api/v1/quiz`)

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/start-quiz/:courseId` | POST | ✅ | Start a new quiz session, fetches weak points + random questions |
| `/complete-quiz-results` | POST | ✅ | Submit quiz answers, updates quizCount, totalQuestions, sumAccuracy, xpEarned, rankScore |
| `/retry-quiz-results` | POST | ✅ | Retry a quiz without incrementing quizCount/totalQuestions, only updates accuracy and XP |

**Start Quiz Request:**
```json
{
  "mode": "FLOW" // or "EXAM"
}
```

**Start Quiz Response (201):**
```json
{
  "status": "success",
  "message": "Quiz session created!",
  "data": {
    "sessionId": "session-uuid",
    "mode": "FLOW",
    "questions": [
      {
        "id": "q-uuid",
        "question": "Question text?",
        "options": ["A", "B", "C", "D"],
        "correctAnswer": "A",
        "explanation": "Explanation of correct answer",
        "explanationOne": "Why 1 is wrong... (if incorrect)",
        "explanationTwo": "Why 2 is wrong... (if incorrect)",
        "explanationThree": "Why 3 is wrong... (if incorrect)"
      }
      // ... 10 questions total (weak points + random)
    ]
  }
}
```

**Complete/Retry Quiz Request:**
```json
{
  "sessionId": "session-uuid",
  "answers": [
    {
      "questionId": "q-uuid",
      "selectedAnswer": "A"
    }
    // ... for all 10 questions
  ]
}
```

**Complete/Retry Quiz Response (200):**
```json
{
  "status": "success",
  "message": "Quiz Completed!",
  "stats": {
    "score": 8,
    "correctAnswers": 8,
    "wrongAnswers": 2,
    "xpEarned": 7.6,
    "accuracy": 82.3
  },
  "answers": [
    {
      "questionId": "q-uuid",
      "question": "Question text?",
      "correctAnswer": "A",
      "userAnswer": "A",
      "correctExplanation": "Explanation...",
      "explanationOne": "...",
      "explanationTwo": "...",
      "explanationThree": "..."
    }
    // ... only correct answers
  ]
}
```

**XP Calculation:**
- `accuracy = (correctCount / quizCount) * 10`
- `xpEarned = (totalQuestions * 0.6) + (accuracy * 0.4)`
- `rankScore` = sum of all `xpEarned` across all courses

**Weak Point Logic:**
- Questions marked `isWeakPoint: true` if answered incorrectly
- Reset to false after 3 consecutive correct answers
- Always included in quiz if available (up to 5 weak point questions + remaining random)

### Rankings Routes (`/api/v1/rankings`)

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/college` | GET | ✅ | Get top 50 users in college ranked by rankScore, with current user's rank |
| `/faculty` | GET | ✅ | Get top 50 users in user's faculty, with current user's rank |
| `/program` | GET | ✅ | Get top 50 users in user's program, with current user's rank |
| `/courses/:courseId` | GET | ✅ | Get top 50 users enrolled in specific course, with current user's rank |

**Response Format (all rankings endpoints):**
```json
{
  "status": "success",
  "rankings": [
    {
      "id": "user-uuid",
      "fullName": "John Doe",
      "rankScore": 524.5
    },
    {
      "id": "user-uuid-2",
      "fullName": "Jane Smith",
      "rankScore": 412.3
    }
    // ... top 50 users
  ],
  "currentUser": {
    "id": "user-uuid",
    "fullName": "Current User",
    "rankScore": 285.7,
    "college": "College Of Humanities and Social sciences",
    "level": "Level 100",
    "rank": 12  // Position among all users in the ranking scope
  }
}
```

**Caching:**
- All ranking endpoints cached for 600 seconds (10 minutes)
- Cache key includes college and level
- Course rankings cached with courseId, college, and level
- Cache invalidated on `rankings:*` pattern when quiz completes

### Payment Routes (`/api/v1/payments`)

Einstein is Remedy's premium tier — **GH¢20/month** via Paystack.

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/payments/initialize` | GET | ✅ | Start Paystack checkout; returns `authorizationUrl` |
| `/payments/initialize/verify/:reference` | GET | ✅ | Verify a completed payment by Paystack reference |
| `/payments/subscription/cancel` | GET | ✅ | Cancel subscription via Paystack `subscription/disable` |

**Initialize Payment Response (200):**
```json
{
  "status": "success",
  "message": "Payment initialized successfully!",
  "data": {
    "authorizationUrl": "https://checkout.paystack.com/xxxxxxxx"
  }
}
```

**Verify Payment Response (200):**
```json
{
  "status": "success",
  "message": "Payment verified Successfully!",
  "data": {
    "result": {
      "isPremium": true,
      "premiuinSince": "2026-06-05T12:00:00.000Z",
      "premiuimExpiry": "2026-07-05T12:00:00.000Z"
    }
  }
}
```

**Payment Flow:**
1. Student calls `/payments/initialize` → redirected to Paystack checkout
2. After payment, Paystack redirects to `FRONTEND_URL/payment/verify`
3. Frontend calls `/payments/initialize/verify/:reference` to confirm premium status
4. Paystack also sends webhook events to process payment and send emails (see below)

**Cancellation:** The only in-app subscription action is full cancellation via `/payments/subscription/cancel`. There is no separate "turn off auto-renew only" endpoint — students who block recurring charges at their bank trigger `invoice.payment_failed` or `subscription.not_renew` webhooks instead.

### Paystack Webhook (`POST /api/v1/webhooks/paystack`)

Configure this URL in the **Paystack Dashboard**:
```
https://api.remedy.codes/api/v1/webhooks/paystack
```

**Authentication:** `x-paystack-signature` header — HMAC SHA512 of the raw request body using `PAYSTACK_SECRET_KEY`. Invalid signatures return `401`.

This route uses a raw JSON body parser (mounted before `express.json()`) so the signature can be verified correctly.

| Event | What happens | Email sent |
|-------|--------------|------------|
| `charge.success` | Activates premium, marks transaction `success` | Welcome to Einstein |
| `charge.failed` | Marks transaction `failed` | Payment declined — try again |
| `subscription.create` | Saves Paystack subscription codes | Subscription confirmed |
| `invoice.update` | Extends premium 30 days (on `status: success`) | Monthly renewal success |
| `invoice.payment_failed` | Sets 3-day grace period on `premiumExpiry` | Urgent payment update |
| `subscription.disable` | Deactivates premium, marks subscription cancelled | Cancellation confirmed |
| `subscription.not_renew` | Marks subscription `non_renewing` | Auto-renew off notice |

Users are resolved via `metadata.userId` (set during checkout) or `customer.email` as fallback. Payment emails use the student's `fullName` and are sent via Resend.

### Rate Limiting

The API enforces three levels of rate limiting via Redis:

| Limiter | Window | Max Requests | Applies To |
|---------|--------|--------------|-----------|
| **API Limiter** | 15 minutes | 100 | All endpoints |
| **Auth Limiter** | 1 hour | 5 | `/auth/register`, `/auth/login`, `/auth/verify-email` |
| **Password Limiter** | 1 hour | 3 | `/auth/forgot-password`, `/auth/reset-password` |

Exceeded limits return `429 Too Many Requests`:
```json
{
  "status": "error",
  "message": "Too many requests on this IP, please try again later"
}
```

### Error Handling

All endpoints return structured error responses:

```json
{
  "status": "error",
  "message": "Descriptive error message",
  "code": "ERROR_CODE"  // Custom error code (e.g., UNAUTHORIZED, USER_EXISTS, etc.)
}
```

HTTP Status Codes:
- `200` – Success
- `201` – Created
- `400` – Bad request (validation error)
- `401` – Unauthorized (invalid/missing token)
- `403` – Forbidden (insufficient permissions)
- `404` – Not found
- `409` – Conflict (e.g., user already exists)
- `429` – Too many requests (rate limited)
- `500` – Internal server error

## 🔒 Security Features

- **Helmet.js**: Content Security Policy (CSP), HSTS, X-Frame-Options, etc.
- **CORS**: Whitelist frontend origin with credential support
- **JWT**: HS256 signing with configurable expiration (access 15m, refresh 7d)
- **Password Security**: bcrypt hashing (12 rounds default, 10-20 configurable)
- **Rate Limiting**: Redis-backed throttling (API, Auth, Password reset tiers)
- **Input Validation**: Zod schemas with descriptive error messages
- **Bot Protection**: Cloudflare Turnstile on web registration
- **Token Refresh**: Automatic refresh token rotation on login
- **Graceful Shutdown**: Proper cleanup on SIGTERM/SIGINT (Prisma disconnect, Redis quit)

## 📊 Logging & Observability

### Wide Event Logging

The `wideLogger` middleware uses **AsyncLocalStorage** to maintain request context across async operations. Each request gets:
- **Trace ID**: Unique request identifier
- **Span ID**: Operation identifier
- **HTTP Metadata**: Method, route, status, duration
- **User Context**: User ID and email (if authenticated)
- **Custom Context**: Controller-added context (e.g., `action`, `user_id`, `email`)

Example log entry:
```json
{
  "ts": "2026-05-11T10:30:45.123Z",
  "sev": "INFO",
  "msg": "http_request_finished",
  "trace": {
    "trace_id": "550e8400-e29b-41d4-a716-446655440000",
    "span_id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8"
  },
  "http": {
    "method": "POST",
    "route": "/api/v1/auth/login",
    "status": 200,
    "duration_ms": 125.45,
    "user_agent": "Mozilla/5.0...",
    "ip": "192.168.1.1"
  },
  "user": {
    "id": "user-uuid",
    "email": "user@example.com"
  },
  "ctx": {
    "action": "user_login",
    "login_success": true
  },
  "host": {
    "name": "api-container",
    "ver": "1.0.0"
  }
}
```

### Logging Stack

- **Pino**: Lightweight, fast JSON logger
- **Pino-Pretty**: Pretty-print logs in development (colored, formatted)
- **AsyncLocalStorage**: Request-scoped context without passing through every function

## 🛠️ Development Workflow

### Code Organization

- **Controllers**: Business logic, request/response handling
- **Middleware**: Cross-cutting concerns (auth, logging, validation)
- **Services**: External integrations (email, cache, OAuth)
- **Utils**: Pure functions and utilities (JWT, password, OTP)
- **Config**: Initialization of external clients (Prisma, Redis, Passport)
- **Routes**: Endpoint definitions and middleware composition
- **Schema**: Zod validation schemas

### Error Handling Pattern

```typescript
// Use catchAsync wrapper to automatically catch errors
export const myController = catchAsync(async (req, res, next) => {
  // Throw custom errors
  if (!condition) {
    throw new AppError('Error message', statusCode, 'ERROR_CODE');
  }
  
  // Database queries (Prisma errors caught by error handler)
  const user = await prisma.user.findUnique(...);
  
  // Response
  res.status(200).json({ status: 'success', data: user });
});
```

### Adding a New Endpoint

1. **Create route handler** in `controllers/`
2. **Wrap with `catchAsync`** for automatic error handling
3. **Add Zod schema** in `schema/` if needed
4. **Define route** in `routes/`
5. **Add middleware** (auth, validation, rate limiting)
6. **Test** with `curl` or Postman

Example:
```typescript
// 1. Controller
export const getUser = catchAsync(async (req: AuthenticatedRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user?.id }
  });
  res.status(200).json({ status: 'success', user });
});

// 2. Route
router.get('/profile', authenticateToken, getUser);
```

## 📝 Contributing Guidelines

1. **Branch naming**: `feature/description` or `fix/description`
2. **Commits**: Descriptive messages (e.g., "feat: add streak milestone tracking")
3. **Code style**: TypeScript strict mode, Prettier formatting
4. **Testing**: Write tests for new features (`npm run test`)
5. **Database changes**: Create migrations (`npx prisma migrate dev`)
6. **Environment**: Add new env vars to `.env.example`

## 📄 License

MIT License – see [LICENSE](LICENSE) file for details.

## 📞 Support

For issues, questions, or contributions:
- **GitHub Issues**: [https://github.com/Remedy-Hq/Remedy-Backend/issues](https://github.com/Remedy-Hq/Remedy-Backend/issues)
- **Email**: [support@remedy.codes](mailto:support@remedy.codes)

---

**Built with ❤️ for KNUST students by Remedy Team**

# Google OAuth
GOOGLE_CLIENT_ID=<from Google Cloud Console>
GOOGLE_CLIENT_SECRET=<from Google Cloud Console>
GOOGLE_CALLBACK_URL=http://localhost:8080/api/v1/auth/google/callback

# Cloudflare R2
CLOUDFLARE_ACCOUNT_ID=<from Cloudflare>
CLOUDFLARE_R2_ACCESS_KEY_ID=<from Cloudflare>
CLOUDFLARE_R2_SECRET_ACCESS_KEY=<from Cloudflare>
CLOUDFLARE_R2_BUCKET_NAME=remedy-bucket
CLOUDFLARE_R2_PUBLIC_URL=https://cdn.remedy.codes

# Cloudflare Turnstile
TURNSTILE_SECRET_KEY=<from Cloudflare>

# AI
GEMINI_API_KEY=<from Google AI Studio>

# Payments
PAYSTACK_SECRET_KEY=<from Paystack>
PAYSTACK_PUBLIC_KEY=<from Paystack>

# Email
RESEND_API_KEY=<from Resend>
EMAIL_FROM=noreply@remedy.codes
```

### Production (Railway)

In production, all environment variables are injected directly by Railway via the dashboard — **no `.env` file is used on the server**. The same variables listed above are configured in the Railway environment settings.

## � Containerisation

The project uses **Docker with a multi-stage build** for efficient production deployments:

### Dockerfile Architecture

**Stage 1 — Builder** (`node:20-alpine AS builder`)
- Installs all dependencies (including dev dependencies) via `npm ci`
- Generates Prisma client with `npx prisma generate`
- Compiles TypeScript to JavaScript (`npm run build`) → `dist/` directory

**Stage 2 — Production** (`node:20-alpine AS production`)
- Installs only production dependencies via `npm ci --omit=dev`
- Regenerates Prisma client (needed for runtime database access)
- Copies compiled `dist/` from builder stage
- Exposes port `8080`
- Starts server with `node dist/server.js`

### Why Two Stages?

The builder stage compiles and prepares the application. The production stage starts fresh with only production dependencies — no TypeScript compiler, no dev tools, no source code. This reduces the final image size from ~500MB to ~80MB.

### .dockerignore

The `.dockerignore` file excludes unnecessary files from the Docker build:

```
node_modules        # Docker runs npm ci inside the container
dist
.env                # Secrets are never baked into images
.env.*
*.log
.git
coverage
```

## 🚀 Deployment — Railway

Remedy is deployed on **Railway** with automatic CI/CD from the GitHub repository.

### How It Works

1. Every push to the `dev` branch triggers an automatic deployment
2. Railway builds the Docker image from the `Dockerfile`
3. Environment variables are set in the **Railway dashboard** (not from `.env` files)
4. The container runs on port `8080` internally
5. Railway handles SSL termination and reverse proxying automatically

### Railway Start Command

Railway runs the following command before starting the server:

```bash
npx prisma migrate deploy && node dist/server.js
```

This ensures pending database migrations are applied before the server starts.

### Custom Domain

Production API: **https://api.remedy.codes**

## 🐳 Docker — Local Testing

Build and run the Docker image locally to test before pushing:

```bash
# Build the image
docker build -t remedy-backend .

# Run the container with local environment variables
docker run --env-file .env -p 8080:8080 remedy-backend
```

Then verify the server is running:

```bash
curl http://localhost:8080/health
```

**Note:** The `--env-file .env` flag passes your local `.env` file to the container. In production, Railway injects all environment variables directly into the container — no `.env` file is used.

## 📡 API Endpoints

### Base URL

**Production:**
```
https://api.remedy.codes/api/v1
```

**Local Development:**
```
http://localhost:8080/api/v1
```

### Authentication Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | No | Register new account |
| POST | `/auth/login` | No | Login with email + password |
| GET | `/auth/me` | Yes | Get current user profile |
| POST | `/auth/logout` | Yes | Logout and clear session |
| POST | `/auth/refresh` | No | Get new access token (token from body or cookie) |
| POST | `/auth/forgot-password` | No | Request password reset email |
| POST | `/auth/reset-password` | No | Reset password with token |
| POST | `/auth/verify-email` | No | Verify email with OTP |
| POST | `/auth/resend-verification` | Yes | Resend verification OTP |
| POST | `/auth/register/complete-profile` | Yes | Complete student profile |
| GET | `/auth/google` | No | Start Google OAuth flow |
| GET | `/auth/google/callback` | No | Google redirect OAuth flow |

### Dashboard Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/dashboard/stats` | Yes | Overall XP, questions attempted, accuracy |
| GET | `/dashboard/streak` | Yes | Streak data and milestone flags |

### Payment Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/payments/initialize` | Yes | Start Paystack checkout for Einstein (GH¢20/month) |
| GET | `/payments/initialize/verify/:reference` | Yes | Verify payment and activate premium |
| GET | `/payments/subscription/cancel` | Yes | Cancel subscription via Paystack |

### Paystack Webhook

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/webhooks/paystack` | Paystack signature | Process payment events and send transactional emails |

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | API health status |

### Authentication

Authenticated endpoints require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <access_token>
```

**Token Details:**
- Access tokens expire in **15 minutes**
- Refresh tokens expire in **7 days**
- Tokens are also set as httpOnly cookies for web clients
- Refresh endpoint accepts token from `req.body.refreshToken` or `req.cookies.refreshToken`

## 🔐 Security Features

### 1. **JWT Authentication**
- Access tokens (15 minutes expiration)
- Refresh tokens (7 days expiration)
- Both signed with strong secrets
- Token verification on protected routes

### 2. **Password Security**
- Bcrypt hashing with 12 rounds
- Minimum 6 characters with uppercase and numbers
- Secure reset token generation using crypto

### 3. **Rate Limiting**
- General API rate limiting: 100 requests per 15 minutes
- Auth-specific rate limiting for login/password reset
- Redis-backed distributed rate limiting

### 4. **CORS Protection**
- Configured for specific frontend origin
- Credentials enabled for same-site requests
- Strict same-site cookie policy

### 5. **HTTP Security Headers**
- Helmet.js enabled with:
  - Content Security Policy (CSP)
  - HSTS (HTTP Strict Transport Security)
  - X-Frame-Options (clickjacking protection)
  - X-Content-Type-Options (MIME sniffing prevention)

### 6. **Input Validation**
- Zod schema validation on all requests
- Type-safe validation with detailed error messages
- Request body, query, and params validation

### 7. **IDOR Protection**
- User ID extracted from JWT token, not from request
- Users can only access/modify their own data
- Faculty and program lookups prevent unauthorized data exposure

### 8. **Data Protection**
- Secure cookie storage (httpOnly, secure flags)
- Password reset tokens hashed before storage
- Email verification tokens with expiration

## 🗄️ Database

### Prisma ORM
Remedy uses Prisma as the ORM for type-safe database operations.

### Database Schema
Key models:
- **User** - Student accounts with profile info
- **Photo** - User profile pictures linked to Cloudflare R2
- **Faculty** - Academic faculties
- **Program** - Degree programs

### Migrations
Database migrations are version-controlled in `prisma/migrations/`:

```bash
# Create new migration after schema changes
npx prisma migrate dev --name add_new_feature

# Review migration before deploying
npx prisma migrate show

# Deploy migrations to production
npx prisma migrate deploy
```

### Seeding
Run database seeders to populate initial data:

```bash
npx prisma db seed
```

See `prisma/seed.ts` for available seed data.

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Standards
- Use TypeScript for all code
- Follow existing code style and conventions
- Write descriptive commit messages
- Add comments for complex logic
- Ensure all tests pass before submitting PR

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📧 Support

For issues, questions, or feedback:
- Open an issue on GitHub
- Contact the development team

## 🙏 Acknowledgments

- KNUST College of Humanities and Social Sciences (COHSS)
- All contributors who have helped with this project

---

**Built with ❤️ for KNUST students**