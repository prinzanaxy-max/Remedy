import { prisma } from "../src/config/prisma"

export const seedPrograms = async() => {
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

    const programs = [
        // School of Business
        { name: 'BSc. Accounting Banking and Finance', degree: 'BSc', facultyId: business.id },
        { name: 'BSc. Human Resource Management', degree: 'BSc', facultyId: business.id },
        { name: 'BSc. Marketing and International Business', degree: 'BSc', facultyId: business.id },
        { name: 'BSc. Hospitality and Tourism Management', degree: 'BSc', facultyId: business.id },
        { name: 'BSc. Logistics and Supply Chain Management/Business Information Technology', degree: 'BSc', facultyId: business.id },

        // Faculty of Law
        { name: 'LLB Law', degree: 'LLB', facultyId: law.id },

        // Faculty of Social Sciences
        { name: 'BA. Economics', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA English', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA. Sociology', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA Geography & Rural Development', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA History', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA. Sociology', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA. Political Studies', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA. Linguistics', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA. Modern Languages (French)', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA. Modern Languages (Akan)', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA. Media and Communication Studies', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA. Social Work', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA. Religious Studies', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA. Linguistics', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA. Human Resource Management', degree: 'BA', facultyId: socialSciences.id },
        { name: 'BA. Public Administration', degree: 'BA', facultyId: socialSciences.id },
    ];

    for(const program of programs) {
        await prisma.program.upsert({
            where: {
                name: program.name
            },
            update: {},
            create: {
                name: program.name,
                degree: program.degree,
                facultyId:program.facultyId
            }
        });
        console.log(`Seeded program: ${program.name}`);
    };
    console.log("All programs seeded!");
}