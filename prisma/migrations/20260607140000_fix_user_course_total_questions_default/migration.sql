-- "totalQuestions" on User Courses was nullable with no default, so it started as NULL
-- on enrollment. Prisma's increment translates to SET totalQuestions = totalQuestions + N,
-- and NULL + N = NULL in Postgres -- so the column could never become a real number,
-- which is why course-progress and dashboard stats always showed 0 questions attempted.
-- Backfill existing NULLs to 0, then make the column NOT NULL with a default of 0.
UPDATE "User Courses" SET "totalQuestions" = 0 WHERE "totalQuestions" IS NULL;
ALTER TABLE "User Courses" ALTER COLUMN "totalQuestions" SET DEFAULT 0;
ALTER TABLE "User Courses" ALTER COLUMN "totalQuestions" SET NOT NULL;