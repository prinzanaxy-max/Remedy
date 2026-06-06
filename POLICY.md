PRIVACY POLICY
Last updated: May 2, 2026

1. WHO WE ARE
Remedy is an AI-powered exam preparation platform designed for university students, starting with students in Ghana's Kwame Nkrumah University of Science and Technology (KNUST). Remedy is accessible via web and mobile applications at remedy.codes.

For privacy-related concerns: hello@remedy.codes

2. DATA WE COLLECT

Personal information:
- Full name and email address
- Profile picture (uploaded or from Google account)
- Google account ID (when using Google sign-in)
- Password (stored as a bcrypt hash only)

Academic profile data:
- Faculty, programme, semester, and level
- Enrolled courses

Activity and performance data:
- Quiz history, scores, and answers
- Study streaks and accuracy metrics
- Identified weak points and subject performance
- Last login timestamp
- Leaderboard rankings

Payment data:
- Transaction records for premium access (processed by Paystack)
- We do not store card numbers, CVV, or mobile money PINs

Technical data:
- JWT authentication tokens
- Rate-limiting identifiers (via Upstash Redis)

3. HOW WE COLLECT YOUR DATA
- Account registration (email/password or Google OAuth)
- Profile setup (faculty, programme, semester, level, courses)
- App usage (quizzes, AI tutoring, progress tracking)
- Payment flow (Paystack)
- Profile picture uploads
- Email communications (welcome, verification, password reset)

4. HOW WE USE YOUR DATA
- To create and manage your account
- To personalise your learning experience
- To power AI tutoring via Gemini AI
- To track study progress, streaks, and quiz history
- To calculate leaderboard rankings
- To process payments and grant premium access
- To send transactional emails
- To protect the platform via rate limiting and security
- To improve Remedy

We do not sell your data. We do not use your data for advertising.

5. THIRD-PARTY SERVICES

Google OAuth — sign-in, receives name/email/photo/Google ID
Gemini AI — AI tutoring and explanations
Paystack — payment processing (card and mobile money)
Cloudflare R2 — profile picture storage
Upstash Redis — rate limiting and caching
Neon (PostgreSQL) — primary database hosting

6. COOKIES AND TOKENS

Web clients: JWT tokens in httpOnly, Secure, SameSite cookies.
Mobile clients: Bearer tokens in Authorization headers.
We do not use cookies for advertising or analytics.

7. DATA STORAGE AND SECURITY
- Passwords hashed with bcrypt
- All data in transit protected by TLS (HTTPS)
- httpOnly cookies prevent JavaScript access to tokens
- HTTP security headers via Helmet
- Rate limiting via Express and Upstash Redis
- CORS policies enforced
- Data hosted on Neon PostgreSQL infrastructure
- Profile pictures on Cloudflare R2

8. DATA RETENTION
- Account data: retained while account is active; deleted within 30 days of request
- Activity data: retained while account exists; deleted on account deletion
- Payment records: retained up to 7 years for legal compliance
- Rate-limiting data: auto-expiring, not persisted long-term

9. YOUR RIGHTS
- Access: request a copy of your data
- Correction: request corrections to inaccurate data
- Deletion: request deletion of your account and data
- Portability: request data in machine-readable format
- Withdrawal of consent
- Objection to processing

Rights granted under Ghana Data Protection Act 2012 (Act 843), GDPR, and CCPA where applicable.
Contact: hello@remedy.codes — we respond within 30 days.

10. CHILDREN'S PRIVACY
Remedy is for users 18+. We do not knowingly collect data from anyone under 18. Contact hello@remedy.codes if you believe a minor has registered.

11. CHANGES TO THIS POLICY
We may update this policy and will notify users of significant changes via email or in-app notice. Continued use after updates constitutes acceptance.

12. CONTACT US
Remedy
hello@remedy.codes
remedy.codes