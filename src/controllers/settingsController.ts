import type { Response } from "express";
import { prisma } from "../config/prisma.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { wideLogger } from "../utils/wideLogger.js";
import { catchAsync } from "../utils/catchAsync.js";
import { AppError } from "../utils/AppError.js";
import { cacheKeys, CacheService } from "../utils/cache.js";
import { emailService } from "../services/email.service.js";
import { comparePasswords, hashPassword } from "../utils/password.js";


// Edit profile
export const editProfile = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    const { fullName, faculty, program, semester } = req.body;

    if(!userId) {
        wideLogger.addCtx('action', 'edit_profile_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    const currentUser = await prisma.user.findUnique({
        where: {
            id: userId,
        },
        select: {
            fullName: true,
            semester: true,
            college: true,
            facultyId: true,
            programId: true,
            faculty: { select: { name: true, id: true } },
            program: { select: { name: true, id: true } },
        }
    });

    if(!currentUser) {
        throw new AppError('User not found!', 404, 'NOT_FOUND');
    };

    const isFacultyChanging = faculty && faculty !== currentUser.faculty?.name;
    const isProgramChanging = program && program !== currentUser.program?.name;

    let userFaculty: any = currentUser.faculty;
    let userProgram: any = currentUser.program;

    if(isFacultyChanging || isProgramChanging) {
        const facultyToUse = faculty || currentUser.faculty?.name;
        
        if(!facultyToUse) {
            throw new AppError('Faculty must be provided or already exist!', 400, 'BAD_REQUEST');
        };

        userFaculty = await prisma.faculty.findUnique({
            where: { name: facultyToUse },
            include: { courses: true }
        });

        if(!userFaculty) {
            wideLogger.addCtx('edit_profile_result', 'faculty_not_found');
            throw new AppError('Faculty not found!', 404, 'NOT_FOUND');
        };

        if(program) {
            userProgram = await prisma.program.findUnique({
                where: {
                    name_facultyId: {
                        name: program,
                        facultyId: userFaculty.id
                    }
                }
            });

            if(!userProgram) {
                wideLogger.addCtx('edit_profile_result', 'program_not_found');
                throw new AppError('Program not found!', 404, 'NOT_FOUND');
            };
        }
    };

    const updateData: any = {};
    if(fullName && fullName !== currentUser.fullName) updateData.fullName = fullName;
    if(semester && semester !== currentUser.semester) updateData.semester = semester;
    if(isFacultyChanging) updateData.facultyId = userFaculty!.id;
    if(userProgram && isProgramChanging) updateData.programId = userProgram.id;

    if(Object.keys(updateData).length > 0) {
        if(isFacultyChanging || isProgramChanging) {
            updateData.rankScore = 0;
        };

        if(isFacultyChanging || isProgramChanging) {
            // Atomically reset enrollments so a partial write never leaves the user in a broken state.
            const finalSemester = updateData.semester || currentUser.semester;
            const coursesToCreate = (userFaculty!.name !== 'Faculty of Social Sciences')
                ? userFaculty!.courses.filter((course: { semester: string | null }) => course.semester === finalSemester)
                : [];

            await prisma.$transaction(async (tx) => {
                await tx.user.update({ where: { id: userId }, data: updateData });
                await tx.userCourse.deleteMany({ where: { userId } });
                await tx.userQuestion.deleteMany({ where: { userId } });
                await Promise.all(coursesToCreate.map((course: { id: string }) =>
                    tx.userCourse.create({
                        data: {
                            userId,
                            courseId: course.id,
                            facultyId: userFaculty!.id,
                            programId: userProgram!.id,
                        }
                    })
                ));
            });
        } else {
            await prisma.user.update({ where: { id: userId }, data: updateData });
        }
    };

    // Bust caches after profile update
    await Promise.all([
        CacheService.delete(cacheKeys.user(userId)),
        CacheService.delete(cacheKeys.userMe(userId)),
        CacheService.delete(cacheKeys.userProfile(userId)),
        CacheService.delete(cacheKeys.userStats(userId)),
        CacheService.delete(cacheKeys.courseProgress(userId)),
        // Bust the user's old ranking buckets by their current (pre-change) identifiers.
        ...(currentUser.college ? [CacheService.delete(cacheKeys.collegeRanking(currentUser.college))] : []),
        ...(currentUser.college && currentUser.facultyId ? [CacheService.delete(cacheKeys.facultyRanking(currentUser.college, currentUser.facultyId))] : []),
        ...(currentUser.college && currentUser.facultyId && currentUser.programId ? [CacheService.delete(cacheKeys.programRanking(currentUser.college, currentUser.facultyId, currentUser.programId))] : []),
    ]);

    wideLogger.addCtx('edit_profile', 'success');
    return res.status(200).json({
        status: 'success',
        message: 'Profile edit successful!'
    });
});

// Change password
export const changePassword = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    const { currentPassword, newPassword } = req.body;

    if(!userId) {
        wideLogger.addCtx('action', 'change_password_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    const user = await prisma.user.findUnique({
        where: {
            id: userId,
        },
        select: {
            id: true,
            password: true,
            email: true,
            fullName: true,
        }
    });

    if(!user) {
        wideLogger.addCtx('change_password_fail', 'user_not_found');
        throw new AppError('Unauthorized User!', 401, 'UNAUTHORIZED');
    };
    
    const isValidatedPassword = await comparePasswords(currentPassword, user.password);

    if(!isValidatedPassword) {
        wideLogger.addCtx('user_id', user.id);
        wideLogger.addCtx('change_password_fail', 'wrong_user_password');
        throw new AppError('Invalid password!', 401, 'UNAUTHORIZED');
    };
    
    wideLogger.addCtx('user_id', user.id);
    const hashedNewPassword = await hashPassword(newPassword);

    await prisma.user.update({
        where: {
            id: user.id
        },
        data: {
            password: hashedNewPassword,
        }
    });

    // Send password change confirmation email
    const username = user.fullName?.split(' ')[0] || 'User';
    await emailService.sendPasswordChangeEmail(user.email, username);

    wideLogger.addCtx('change_password_result', 'success');
    return res.status(200).json({
        status: 'success',
        message: 'Password change successful!',
    });
});

// Delete user account
export const deleteAccount = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id;
    if(!userId) {
        wideLogger.addCtx('action', 'delete_account_unauthorized');
        throw new AppError('Unauthorized user!', 401, 'UNAUTHORIZED');
    };

    const user = await prisma.user.findUnique({
        where: { 
            id: userId 
        },
        select: {
            fullName: true,
            email: true,
        }
    });

    await prisma.user.delete({
        where: { id: userId }
    });
    wideLogger.addCtx('action', 'account_deleted');

    const username = user?.fullName?.split(' ')[0];
    const email = user?.email;
    const deletionDate = new Date();

    if(email && username) {
        await emailService.sendDeletionEmail(email, username, deletionDate);
    };

    return res.status(200).json({ 
        status: 'success',
        message: 'Account scheduled for deletion in 30 days'
    });
});