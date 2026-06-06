-- Drop global unique on question text so the same question can exist per course (multi-faculty JSON files).
DROP INDEX IF EXISTS "Questions_question_key";

-- Enforce uniqueness per course instead.
CREATE UNIQUE INDEX "Questions_courseId_question_key" ON "Questions"("courseId", "question");
