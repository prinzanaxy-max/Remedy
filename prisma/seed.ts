import { prisma } from '../src/config/prisma';
import { cacheKeys, CacheService }  from '../src/utils/cache.js'
import { seedCourses } from './seedCourses';
import { seedQuestions } from './seedQuestions';
import { seedFaculties } from './seedFaculties';
import { seedPrograms } from './seedPrograms';

function parseSeedArgs() {
    const args = process.argv.slice(2);
    const questionsOnly = args.includes('--questions-only');
    const resumeIdx = args.indexOf('--resume-from');
    const resumeFrom = resumeIdx >= 0 ? args[resumeIdx + 1] : undefined;
    const skipCache = args.includes('--skip-cache');

    return { questionsOnly, resumeFrom, skipCache };
}

async function cacheCourseQuestions() {
    console.log('Commencing caching of questions!');

    const courses = await prisma.course.findMany({
        select: {
            id: true,
            courseName: true,
            courseCode: true,
        },
    });

    await Promise.all(
        courses.map(async (course) => {
            const questions = await prisma.question.findMany({
                where: { courseId: course.id },
                select: {
                    id: true,
                    courseId: true,
                    courseCode: true,
                    courseName: true,
                    question: true,
                    options: true,
                    correctAnswer: true,
                    correctExplanation: true,
                    explanationOne: true,
                    explanationTwo: true,
                    explanationThree: true,
                },
            });

            if (questions.length === 0) return;

            const cacheKey = cacheKeys.question(course.id);
            await CacheService.set(cacheKey, questions, 31536000);
            console.log(`Cached ${questions.length} questions for ${course.courseCode} ${course.courseName}`);
        })
    );

    console.log(`All questions cached for ${courses.length} courses`);
}

const seedData = async () => {
    const { questionsOnly, resumeFrom, skipCache } = parseSeedArgs();

    console.log("Starting Remedy seeding... \n");

    if (!questionsOnly) {
        console.log("Commencing seeding of faculties...\n");
        await seedFaculties();

        console.log("Commencing seeding of programs...\n");
        await seedPrograms();

        console.log("Commencing seeding of courses...\n");
        await seedCourses();
    } else {
        console.log("Skipping faculties, programs, and courses (--questions-only)\n");
    }

    console.log("Commencing seeding of questions...\n");
    await seedQuestions({ resumeFrom });

    if (!skipCache) {
        await cacheCourseQuestions();
    }

    console.log('Remedy database fully seeded!');
};

seedData()
    .catch((error) => {
        console.error("Error seeding database: ", error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
        process.exit(0);
    });
