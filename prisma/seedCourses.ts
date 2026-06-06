import { prisma } from "../src/config/prisma";

export const seedCourses = async() => {
    const business = await prisma.faculty.findUnique({
        where: {
            name: "School of Business"
        }
    });

    const law = await prisma.faculty.findUnique({
        where: {
            name: "Faculty of Law"
        }
    })

    const socialSciences = await prisma.faculty.findUnique({
        where: {
            name: "Faculty of Social Sciences"
        }
    });

    if(!business || !law || !socialSciences) {
        throw new Error("Faculties not seeded -run seedFaculties first!")
    };

    const courses = [
        // ── School of Business — Level 100 Semester 1 ──
        {
            courseCode: 'AFS 161',
            courseName: 'Ethics In Traditional African Society',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'BSBA 155',
            courseName: 'Business Maths',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'BSBA 151',
            courseName: 'Business In Ghana',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'ENGL 157',
            courseName: 'Communication Skills I',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'FC 181',
            courseName: 'French For Communication I',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'ISD 155',
            courseName: 'ICT In Business',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'BSBA 153',
            courseName: 'Sociology For Business',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'BSBA 161',
            courseName: 'Career Planning',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },

        // ── School of Business — Level 100 Semester 2 ──
        {
            courseCode: 'AFS 162',
            courseName: 'Traditional System Of Conflict Resolution In Africa',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },
        {
            courseCode: 'BSBA 156',
            courseName: 'Business Communication',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },
        {
            courseCode: 'ENGL 158',
            courseName: 'Communication Skills II',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },
        {
            courseCode: 'FC 182',
            courseName: 'French For Communication',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },
        {
            courseCode: 'BSBA 158',
            courseName: 'Logical And Critical Thinking',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },
        {
            courseCode: 'BSBA 154',
            courseName: 'Introduction To Psychology',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },
        {
            courseCode: 'BSBA 152',
            courseName: 'Business Statistics',
            facultyId: business.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },

        // ── Faculty of Law — Level 100 Semester 1 ──
        {
            courseCode: 'LAW 151',
            courseName: 'Contract Law',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'SOC 153',
            courseName: 'Sociology',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'LAW 183',
            courseName: 'Ghana Legal Systems I',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'LAW 145',
            courseName: 'Legal Writing And Study Skills I',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'LAW 185',
            courseName: 'Constitutional Law',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'ENGL 157',
            courseName: 'Communication Skills I.',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'AFS 161',
            courseName: 'Ethics In Traditional African Society.',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },

        // ── Faculty of Law — Level 100 Semester 2 ──
        {
            courseCode: 'LAW 152',
            courseName: 'Contract Law II',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },
        {
            courseCode: 'LAW 184',
            courseName: 'Ghana Legal Systems II',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },
        {
            courseCode: 'LAW 146',
            courseName: 'Legal Writing And Study Skills II',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },
        {
            courseCode: 'SOC 154',
            courseName: 'Sociology II',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },
        {
            courseCode: 'LAW 186',
            courseName: 'Constitutional Law II',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },
        {
            courseCode: 'ENGL 158',
            courseName: 'Communication Skills II.',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },
        {
            courseCode: 'AFS 166',
            courseName: 'Myths And Symbolism In African Culture',
            facultyId: law.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },

        // ── Faculty of Social Sciences — Level 100 Semester 1 ──
        {
            courseCode: 'AFS 171',
            courseName: 'Legal Systems Of Ghana',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'CSM 183',
            courseName: 'Introduction to Computers I',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'ENGL 157',
            courseName: 'Comm Skills I',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'GEOG 151',
            courseName: 'Introduction to Physical Environmental Systems',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'GEOG 153',
            courseName: 'Introduction to  Human Geography I',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'GEOG 155',
            courseName: 'Development Of Geographic Thought I',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'POL 151',
            courseName: 'Introduction to Political Studies I',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'POL 155',
            courseName: 'Introduction to Political Thoery',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'STAT 153',
            courseName: 'Statistical Methods I',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'GEOG 255',
            courseName: 'Principles Of Cartography',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'SOC 255',
            courseName: 'Urban Society',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'COMS 151',
            courseName: 'Communication Studies I',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'COMS 153',
            courseName: 'Culture Morality And Ethics In Communication',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'PA 151',
            courseName: 'Introduction To Public Administration I',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'PA 153',
            courseName: 'Public Administration I',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'MATH 153',
            courseName: 'Statistical Methods I',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'LING 151',
            courseName: 'Nature Of Language',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
        {
            courseCode: 'LING 153',
            courseName: 'Introduction To General Linguistics',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },

        // ── Faculty of Social Sciences — Level 100 Semester 2 ──
        {
            courseCode: 'SOC 152',
            courseName: 'Socialization',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 2'
        },
        {
            courseCode: 'ENGL 158',
            courseName: 'Comm Skills II',
            facultyId: socialSciences.id,
            level: 'Level 100',
            semester: 'Semester 1'
        },
    ];

    for(const course of courses) {
        await prisma.course.upsert({
            where: {
                courseCode_courseName: {
                    courseCode: course.courseCode,
                    courseName: course.courseName,
                },
                facultyId: course.facultyId,
            },
            update: {},
            create: {
                courseCode: course.courseCode,
                courseName: course.courseName,
                facultyId: course.facultyId,
                level: course.level,
                semester: course.semester,
            },
        });
        console.log(`Seeded course: ${course.courseCode} - ${course.courseName}`);
    };

    console.log("All courses seeded!");
};