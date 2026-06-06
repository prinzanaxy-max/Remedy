import { prisma } from "../src/config/prisma";
import { join, dirname, basename } from 'path';
import { readFileSync, readdirSync } from 'fs';
import { fileURLToPath } from 'url';

interface SeedQuestions {
    courseCode: string,
    courseName: string,
    question: string,
    options: string[],
    correctAnswer: string,
    correctExplanation: string,
    explanationOne: string,
    explanationTwo: string,
    explanationThree: string,
};

export interface SeedQuestionsOptions {
    /** File name (e.g. ENGL157.json) or full path to start from; earlier files are skipped */
    resumeFrom?: string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function withRetry<T>(fn: () => Promise<T>, label: string, attempts = 4): Promise<T> {
    let lastError: unknown;
    for (let i = 1; i <= attempts; i++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error;
            if (i === attempts) break;
            const delay = 1000 * i;
            console.warn(`${label} failed (attempt ${i}/${attempts}), retrying in ${delay}ms...`);
            await sleep(delay);
        }
    }
    throw lastError;
}

function listQuestionFiles(baseDir: string) {
    const files: { path: string; semester: string; name: string }[] = [];
    const semesters = ['semester 1', 'semester 2'];

    for (const semester of semesters) {
        const semesterPath = join(baseDir, 'data', semester);
        const jsonFiles = readdirSync(semesterPath)
            .filter((file) => file.endsWith('.json'))
            .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));

        for (const file of jsonFiles) {
            files.push({
                path: join(semesterPath, file),
                semester,
                name: file,
            });
        }
    }

    return files;
}

export const seedQuestions = async (options: SeedQuestionsOptions = {}) => {
    const __dirname = dirname(fileURLToPath(import.meta.url));
    const files = listQuestionFiles(__dirname);

    let startIndex = 0;
    if (options.resumeFrom) {
        const needle = options.resumeFrom.toLowerCase();
        const idx = files.findIndex(
            (f) =>
                f.name.toLowerCase() === needle ||
                f.path.toLowerCase().includes(needle) ||
                basename(f.path).toLowerCase() === needle
        );
        if (idx === -1) {
            throw new Error(
                `Resume file not found: "${options.resumeFrom}". Available: ${files.map((f) => f.name).join(', ')}`
            );
        }
        startIndex = idx;
        console.log(`Resuming question seed from ${files[idx].name} (${files.length - idx} file(s) remaining)\n`);
    }

    for (let i = startIndex; i < files.length; i++) {
        const file = files[i];
        const raw = readFileSync(file.path, 'utf-8');
        const questions: SeedQuestions[] = JSON.parse(raw);
        const courseSet = new Set<string>();

        for (const q of questions) {
            const course = await withRetry(
                () =>
                    prisma.course.findUnique({
                        where: {
                            courseCode_courseName: {
                                courseCode: q.courseCode,
                                courseName: q.courseName,
                            },
                        },
                    }),
                `find course ${q.courseCode}`
            );

            if (!course) {
                console.warn(`Course not found for code ${q.courseCode} - ${q.courseName} - skipping!`);
                continue;
            }

            courseSet.add(course.id);

            const questionData = {
                question: q.question,
                options: q.options,
                correctExplanation: q.correctAnswer,
                correctAnswer: q.correctAnswer,
                explanationOne: q.explanationOne || "",
                explanationTwo: q.explanationTwo || "",
                explanationThree: q.explanationThree || "",
            };

            await withRetry(async () => {
                const existing = await prisma.question.findFirst({
                    where: {
                        courseId: course.id,
                        question: q.question,
                    },
                });

                if (existing) {
                    await prisma.question.update({
                        where: { id: existing.id },
                        data: questionData,
                    });
                } else {
                    await prisma.question.create({
                        data: {
                            courseId: course.id,
                            courseCode: course.courseCode,
                            courseName: course.courseName,
                            ...questionData,
                        },
                    });
                }
            }, `upsert question for ${q.courseCode}`);
        }

        for (const courseId of courseSet) {
            const totalQuestions = await withRetry(
                () =>
                    prisma.question.count({
                        where: { courseId },
                    }),
                'count questions'
            );

            const course = await withRetry(
                () =>
                    prisma.course.update({
                        where: { id: courseId },
                        data: { totalQuestions },
                    }),
                'update course total'
            );

            console.log(`Updated course ${course.courseCode} with ${totalQuestions} questions`);
        }

        console.log(`Seeded questions from ${file.path}`);
    }

    console.log('All questions for all courses seeded successfully!');
};
