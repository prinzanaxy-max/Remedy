import { prisma } from '../src/config/prisma';

export const seedFaculties = async() => {
    const faculties = [
        { name: 'School of Business' },
        { name: 'Faculty of Law' },
        { name: 'Faculty of Social Sciences' },
    ];

    for(const faculty of faculties) {
        await prisma.faculty.upsert({
            where: {
                name: faculty.name
            },
            update: {},
            create: {
                name: faculty.name
            }
        });
        console.log(`Seeded faculty: ${faculty.name}`)
    };

    console.log("All faculties seeded!");
};