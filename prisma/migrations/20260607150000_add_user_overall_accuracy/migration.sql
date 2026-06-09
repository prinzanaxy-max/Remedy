-- Add a denormalized "overallAccuracy" on Users, kept in sync alongside rankScore
-- (see quizController completeQuizResults/retryQuizResults), so /rankings can
-- show each user's real quiz accuracy without an aggregate join per request.
ALTER TABLE "Users" ADD COLUMN "overallAccuracy" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- Backfill from existing UserCourse aggregates using the same formula as
-- /dashboard/stats: sum(sumAccuracy) / sum(quizCount) across all enrolled courses.
UPDATE "Users" u
SET "overallAccuracy" = COALESCE(sub.avg_accuracy, 0)
FROM (
    SELECT
        "userId",
        CASE WHEN SUM("quizCount") > 0
             THEN SUM("sumAccuracy") / SUM("quizCount")
             ELSE 0
        END AS avg_accuracy
    FROM "User Courses"
    GROUP BY "userId"
) sub
WHERE u.id = sub."userId";