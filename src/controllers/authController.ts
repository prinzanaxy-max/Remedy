import type { Request, Response } from "express";
import { prisma } from '../config/prisma.js'
import { comparePasswords, hashPassword } from '../utils/password.js'
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../utils/jwt.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import crypto from 'crypto';
import { env } from "../env.js";
import { emailService } from "../services/email.service.js";
import { validateTurnstile } from "../utils/turnstile.js";
import { generateOTP } from "../utils/otp.js";
import { wideLogger } from "../utils/wideLogger.js";
import { catchAsync } from "../utils/catchAsync.js";
import { AppError } from "../utils/AppError.js";
import { CacheService, cacheKeys } from "../utils/cache.js";

// Register User
export const registerUser = catchAsync(async(req: Request, res: Response) => {
        const { email, password, turnstileToken } = req.body;
        // isWeb to be defined by frontend developer on request header just for the register route!
        const isWeb = req.headers['x-client-platform'] === 'web';

        if(isWeb) {
            const turnstileResult = await validateTurnstile(turnstileToken, req.ip ?? '');

            if(!turnstileResult?.success) {
                throw new AppError('Bot detected!', 403, 'BOT_DETECTED');
            };
        };

        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if(existingUser) {
            throw new AppError('User already exists!', 400, 'USER_EXISTS');
        };

        const hashedPassword = await hashPassword(password);
        const otp = generateOTP();
        const hashedVerifyToken = await hashPassword(otp);

        // Use interactive transaction so user creation + refresh-token write are atomic.
        const { newUser, accessToken, refreshToken } = await prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    email,
                    password: hashedPassword,
                    verifyToken: hashedVerifyToken,
                    verifyTokenExpires: new Date(Date.now() + 15 * 60 * 1000),
                }
            });

            const [at, rt] = await Promise.all([
                generateAccessToken({ id: user.id, email: user.email }),
                generateRefreshToken({ id: user.id, email: user.email }),
            ]);

            const hashedRt = await hashPassword(rt);

            await tx.user.update({
                where: { id: user.id },
                data: {
                    refreshToken: hashedRt,
                    refreshTokenExpires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                    lastLogin: new Date(),
                }
            });

            return { newUser: user, accessToken: at, refreshToken: rt };
        });

        res.cookie('token', accessToken, {
            httpOnly: true,
            secure: env.APP_STAGE === 'production',
            sameSite: 'strict',
            maxAge: 15 * 60 * 1000 
        });

        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: env.APP_STAGE === 'production',
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000 
        });

        await emailService.sendVerificationOTPEmail(newUser.email, otp, newUser.email.split('@')[0]);
        
        wideLogger.addCtx('user_id', newUser.id);
        wideLogger.addCtx('action', 'user_registered');
        return res.status(201).json({
            message: 'User account created successfully! Please check your email for the verification code!',
            accessToken,
            refreshToken,
            user: {
                id: newUser.id,
                email: newUser.email,
                isVerified: newUser.isVerified,
                createdAt: newUser.createdAt,
                updatedAt: newUser.updatedAt,
            },
        });
});

// Login User
export const loginUser = catchAsync(async(req: Request, res: Response) => {
        wideLogger.addCtx('action', 'user_login');
        const { email, password } = req.body;
        
        wideLogger.addCtx('email', email);

        const user = await prisma.user.findUnique({
            where: { email } 
        });

        if(!user) {
            wideLogger.addCtx('login_fail_reason', 'user_not_found');
            throw new AppError('Invalid email or password!', 401, 'UNAUTHORIZED');
        };

        const isValidatedPassword = await comparePasswords(password, user.password);

        if(!isValidatedPassword) {
            wideLogger.addCtx('user_id', user.id);
            wideLogger.addCtx('login_fail_reason', 'invalid_password');
            throw new AppError('Invalid email or password!', 401, 'UNAUTHORIZED');
        };

        wideLogger.addCtx('user_id', user.id);

        const accessToken = await generateAccessToken({
            id: user.id,
            email: user.email,
        });

        const refreshToken = await generateRefreshToken({
            id: user.id,
            email: user.email,
        });

        const hashedRefreshToken = await hashPassword(refreshToken)

        await prisma.user.update({
            where: { id: user.id },
            data: {
                refreshToken: hashedRefreshToken,
                refreshTokenExpires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                lastLogin: new Date()
            }
        });

        res.cookie('token', accessToken, {
            httpOnly: true,
            secure: env.APP_STAGE === 'production',
            sameSite: 'strict',
            maxAge: 15 * 60 * 1000
        });

        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: env.APP_STAGE === 'production',
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        wideLogger.addCtx('login_success', true);
        return res.status(200).json({
            message: "User login successful!",
            accessToken,
            refreshToken,
            user: {
                id: user.id,
                email: user.email,
            }
        });
});

// Forgot Password
export const forgotPassword = catchAsync(async(req: Request, res: Response) => {
    wideLogger.addCtx('action', 'forgot_password');
    const { email } = req.body;
    wideLogger.addCtx('email', email);

    const user = await prisma.user.findUnique({ where: { email } });

     const silentOk = () => res.status(200).json({
        message: 'If user email exists, a reset link has been sent.'
    });

    if(!user) {
        wideLogger.addCtx('forgot_pwd_result', 'user_not_found_silent');
        return silentOk();
    };

    wideLogger.addCtx('user_id', user.id);

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    await prisma.user.update({
        where: { id: user.id },
        data: {
            resetToken: hashedToken,
            resetTokenExpires: new Date(Date.now() + 900000),
        }
    });

    const sent = await emailService.sendPasswordResetEmail(email, resetToken);

    if(!sent) {
        wideLogger.addCtx('forgot_pwd_result', 'email_send_failed');
        throw new AppError('Failed to send reset password email!', 500, 'EMAIL_SEND_FAILED');
    };

    wideLogger.addCtx('forgot_pwd_result', 'success');
    return silentOk();
});

// Reset Password
export const resetPassword = catchAsync(async(req: Request, res: Response) => {
        wideLogger.addCtx('action', 'reset_password');
        const { token, newPassword } = req.body;

        if(!token || !newPassword) {
            wideLogger.addCtx('reset_password_result', 'missing_fields');
            throw new AppError('Token and new password are required!', 400, 'MISSING_FIELDS');
        };

        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

        const user = await prisma.user.findFirst({
            where: {
                resetToken: hashedToken,
                resetTokenExpires: { gt: new Date() }
            }
        });

        if(!user) {
            wideLogger.addCtx('reset_password_result', 'invalid_token');
            throw new AppError('Invalid or expired token', 404, 'INVALID_TOKEN');
        };

        wideLogger.addCtx('user_id', user.id);
        const hashedNewPassword = await hashPassword(newPassword);

        await prisma.user.update({
            where: {id: user.id},
            data: {
                password: hashedNewPassword,
                resetToken: null,
                resetTokenExpires: null,
                refreshToken: null,
                refreshTokenExpires: null,
            }
        });

        wideLogger.addCtx('reset_password_result', 'success');
        return res.status(200).json({
            message: 'Password reset successful!'
        });
});

// Complete Profile
export const completeProfile = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
        wideLogger.addCtx('action', 'complete_profile');
        if (!req.user) {
            wideLogger.addCtx('complete_profile_result', 'unauthorized');
            throw new AppError('req.user not defined in complete profile!', 401, 'UNAUTHORIZED');
        };

        const userId = req.user.id;
        const userEmail = req.user.email;
        wideLogger.addCtx('user_id', userId);
        wideLogger.addCtx('email', userEmail);

        const { fullName, faculty, program, semester, college, level } = req.body;

        const userFaculty = await prisma.faculty.findUnique({
            where: {name: faculty},
            include: {
                courses: true,
            }
        });

        if(!userFaculty) {
            wideLogger.addCtx('complete_profile_result', 'faculty_not_found');
            throw new AppError('Faculty not found!', 404, 'NOT_FOUND');
        };

        const userProgram = await prisma.program.findUnique({
            where: {
                name: program,
                facultyId: userFaculty.id
            }
        });

        if(!userProgram) {
            wideLogger.addCtx('complete_profile_result', 'program_not_found');
            throw new AppError('Program not found!', 404, 'NOT_FOUND');
        };

        const completeUser = await prisma.user.update({
            where: { id: userId },
            data: {
                fullName,
                facultyId: userFaculty.id,
                programId: userProgram.id,
                semester,
                college, 
                level,
                isProfileComplete: true
            },
            select: {
                id: true,
                email: true,
                fullName: true,
                level: true,
                semester: true,
                faculty: { select: { name: true } },
                program: { select: { name: true } },
                isProfileComplete: true
            }
        });

        await CacheService.invalidatePattern(cacheKeys.user(userId));
        await CacheService.delete(cacheKeys.userMe(userId));

        // Invalidate rankings caches when a new user joins
        await Promise.all([
            CacheService.invalidatePattern(`college:${college}:*`),
            CacheService.invalidatePattern(`faculty:${college}:*`),
            CacheService.invalidatePattern(`program:${college}:*`),
        ]);

        if(!completeUser){
            throw new AppError('User profile not completed. Check for presence of access token!', 400, 'PROFILE_NOT_COMPLETED');
        };

        // Automatic enrollment into courses
        for(const course of userFaculty.courses){
            if(course.semester !== completeUser.semester || completeUser.faculty?.name === 'Faculty of Social Sciences') continue;
                await prisma.userCourse.upsert({
                    where: {
                        userId_courseId: {
                            userId: userId,
                            courseId: course.id
                        }
                    },
                    update: {},
                    create: {
                        userId: userId,
                        courseId: course.id, 
                        facultyId: userFaculty.id,
                        programId: userProgram.id,
                    }
                });
        };

        const accessToken = await generateAccessToken({
            id: userId,
            email: userEmail,
        });

        const refreshToken = await generateRefreshToken({
            id: userId,
            email: userEmail,
        });

        const hashedRefreshToken = await hashPassword(refreshToken);

        await prisma.user.update({
            where: { id: userId },
            data: {
                refreshToken: hashedRefreshToken,
                refreshTokenExpires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                lastLogin: new Date()
            }
        });

        const userCourses = await prisma.userCourse.findMany({
            where: {
                userId: userId
            },
            select: {
                courseId: true,
                course: {
                    select: {
                        id: true,
                        courseCode: true,
                        courseName: true,
                    }
                }
            }
        });

        // Send a simple welcome email now that the profile is complete
        await emailService.sendWelcomeEmail(userEmail, fullName.split(' ')[0]);

        wideLogger.addCtx('complete_profile_result', 'success');
        return res.status(200).json({
            message: "User profile completed!",
            accessToken,
            refreshToken,
            user: {
                userCourses: userCourses,
                ...completeUser,
            }
        });
});

export const enrollSocialSciences = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    wideLogger.addCtx('action', 'enroll_social_science_user');
    const { selectedCourses } = req.body;

    const userId = req.user?.id;
    if (!userId) {
        wideLogger.addCtx('enroll_social_sciences_result', 'unauthorized');
        throw new AppError('User not authenticated!', 401, 'UNAUTHORIZED');
    };

    if (!Array.isArray(selectedCourses) || selectedCourses.length === 0) {
        wideLogger.addCtx('enroll_social_sciences_result', 'invalid_courses');
        throw new AppError('Selected courses array is required!', 400, 'INVALID_COURSES');
    };

    wideLogger.addCtx('user_id', userId);

    // Get user and their program info
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            fullName: true,
            semester: true,
            programId: true,
            program: {
                select: { id: true }
            }
        }
    });

    if (!user) {
        wideLogger.addCtx('enroll_social_sciences_result', 'user_not_found');
        throw new AppError('User not found!', 404, 'USER_NOT_FOUND');
    };

    if (!user.programId) {
        wideLogger.addCtx('enroll_social_sciences_result', 'profile_incomplete');
        throw new AppError('Please complete your profile first before enrolling in courses!', 400, 'PROFILE_INCOMPLETE');
    };

    const userFaculty = await prisma.faculty.findUnique({
        where: { name: 'Faculty of Social Sciences' },
        include: {
            courses: true,
        },
    });

    if (!userFaculty) {
        wideLogger.addCtx('enroll_social_sciences_result', 'faculty_not_found');
        throw new AppError('Faculty not found!', 404, 'NOT_FOUND');
    };

    // Filter courses based on selected course codes from frontend
    const coursesToEnroll = userFaculty.courses.filter(course => 
        selectedCourses.includes(course.courseCode)
    );

    if (coursesToEnroll.length === 0) {
        wideLogger.addCtx('enroll_social_sciences_result', 'no_valid_courses');
        throw new AppError('No valid courses found for enrollment!', 400, 'NO_VALID_COURSES');
    };

    await prisma.$transaction(async (tx) => {
        await tx.userCourse.deleteMany({ where: { userId } });

        await Promise.all(coursesToEnroll.map(course =>
            tx.userCourse.upsert({
                where: { userId_courseId: { userId, courseId: course.id } },
                update: {},
                create: {
                    userId,
                    courseId: course.id,
                    facultyId: userFaculty.id,
                    programId: user.programId!,
                },
            })
        ));
    });

    wideLogger.addCtx('enroll_social_sciences_result', 'success');
    wideLogger.addCtx('courses_enrolled', coursesToEnroll.length);

    return res.status(200).json({
        message: `Successfully enrolled in ${coursesToEnroll.length} course(s)!`,
        enrolledCourses: coursesToEnroll.map(c => ({
            courseId: c.id,
            courseCode: c.courseCode,
            courseName: c.courseName
        }))
    });
});

// Refresh Token
export const refreshToken = catchAsync(async(req: Request, res: Response) => {
        wideLogger.addCtx('action', 'refresh_token');
        // Accept from body (email/password login) or cookie (OAuth sessions).
        const refreshToken: string | undefined =
            req.body.refreshToken ?? req.cookies?.refreshToken;

        if(!refreshToken) {
            wideLogger.addCtx('refresh_token_result', 'missing_token');
            throw new AppError("Refresh token required!", 401, 'MISSING_TOKEN');
        };

        const payload = await verifyRefreshToken(refreshToken);

        const user = await prisma.user.findUnique({
            where: {
                id: payload.id,
                refreshTokenExpires: { gt: new Date() }
            }
        });

        if(!user || !user.refreshToken) {
            wideLogger.addCtx('refresh_token_result', 'invalid_user_or_expired');
            throw new AppError("Invalid or expired refresh token!", 401, 'INVALID_TOKEN');
        };

        wideLogger.addCtx('user_id', user.id);
        const isMatch = await comparePasswords(refreshToken, user.refreshToken!);

        if(!isMatch) {
            wideLogger.addCtx('refresh_token_result', 'mismatch');
            throw new AppError("Invalid or expired refresh token!", 401, 'INVALID_TOKEN');
        };

        const newAccessToken = await generateAccessToken({
            id: user.id,
            email: user.email,
        });

        wideLogger.addCtx('refresh_token_result', 'success');
        return res.status(200).json({
            status: 'success',
            data: {
                newAccessToken
            }
        });
});

// Callback Url
export const googleCallback = catchAsync(async(req: AuthenticatedRequest, res: Response): Promise<void | Response> => {
        wideLogger.addCtx('action', 'google_callback');
        const user = req.user;

        if(!user) {
            wideLogger.addCtx('google_auth_result', 'no_user');
            const frontendUrl = env.FRONTEND_URL || 'https://remedy.codes';
            return res.redirect(`${frontendUrl}?error=auth_failed`);
        };

        wideLogger.addCtx('user_id', user.id);
        wideLogger.addCtx('email', user.email);

        const accessToken = await generateAccessToken({
            id: user.id,
            email: user.email,
        });

        const refreshToken = await generateRefreshToken({
            id: user.id,
            email: user.email,
        });

        const hashedRefreshToken = await hashPassword(refreshToken);

        await prisma.user.update({
            where: { id: user.id },
            data: {
                refreshToken: hashedRefreshToken,
                refreshTokenExpires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                lastLogin: new Date()
            }
        });

        res.cookie('token', accessToken, {
            httpOnly: true,
            secure: env.APP_STAGE === 'production',
            sameSite: 'strict',
            maxAge: 15 * 60 * 1000 
        });

        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: env.APP_STAGE === 'production',
            sameSite: 'strict',
            maxAge: 604800000 
        });

        wideLogger.addCtx('google_auth_result', 'success');
        const frontendUrl = env.FRONTEND_URL || 'https://remedy.codes/dashboard';
        // Include the access token as a URL param so the frontend(web) can
        // extract it into memory(the refresh token stays in the HttpOnly cookie).
        return res.redirect(`${frontendUrl}?accessToken=${accessToken}`);
});

// Verify Email with OTP
export const verifyEmail = catchAsync(async(req: Request, res: Response ) => {
        const { otp, email } = req.body;

        if(!otp || typeof otp !== 'string') {
            wideLogger.addCtx('verify_email_result', 'fail');
            throw new AppError('Verification OTP is required!', 400, 'MISSING_OTP');
        };
        if(!email) {
            wideLogger.addCtx('verify_email_result', 'fail');
            throw new AppError('Verification email is required!', 400, 'MISSING_EMAIL');
        };

        const user = await prisma.user.findUnique({
            where: {
                email: email
            }
        });

        if(!user || !user.verifyToken) {
            wideLogger.addCtx('verify_email_result', 'fail');
            throw new AppError('User not found!', 404, 'USER_NOT_FOUND');
        }

        if(!user.verifyTokenExpires || user.verifyTokenExpires < new Date()) {
            wideLogger.addCtx('verify_email_result', 'fail');
            throw new AppError('Verification code has expired. Please request a new one.', 400, 'OTP_EXPIRED');
        }

        const isMatch = await comparePasswords(otp, user.verifyToken);

        if(!isMatch) {
            wideLogger.addCtx('verify_email_result', 'fail');
            throw new AppError('Invalid OTP, please enter the right OTP', 400, 'INVALID_OTP');
        };
        
        wideLogger.addCtx('user_id', user.id);
        await prisma.user.update({
            where: { id: user.id },
            data: {
                isVerified: true,
                verifyToken: null,
                verifyTokenExpires: null
            }
        });

        await CacheService.delete(cacheKeys.userMe(user.id));

        wideLogger.addCtx('verify_email_result', 'success');
        return res.status(200).json({
            status: 'success',
            message: 'Email verified successfully! You can now log in.'
        });
});

export const resendVericationEmail = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
        wideLogger.addCtx('action', 'resend_verification_email');
        wideLogger.addCtx('user_id', req.user?.id);
        
        const user = await prisma.user.findUnique({
            where: { id: req.user!.id }
        });

        if(user?.isVerified) {
            wideLogger.addCtx('resend_verification_result', 'already_verified');
            throw new AppError('User already verified!', 400, 'ALREADY_VERIFIED');
        };

        const otp = generateOTP();
        const hashedVerifyToken = await hashPassword(otp);

        await prisma.user.update({
            where: { id: user!.id },
            data: {
                verifyToken: hashedVerifyToken,
                verifyTokenExpires: new Date(Date.now() + 15 * 60 * 1000)
            }
        });

        await emailService.sendVerificationOTPEmail(user!.email, otp, user!.email.split('@')[0]);

        wideLogger.addCtx('resend_verification_result', 'success');
        return res.status(200).json({
            message: 'Verification OTP sent to your email!'
        });
});

// Logout
export const logoutUser = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
    wideLogger.addCtx('action', 'user_logout');
    if(req.user) {
        const userId = req.user?.id;
        wideLogger.addCtx('user_id', userId);

        await prisma.user.update({
        where: { id: userId },
        data: {
            refreshToken: null,
            refreshTokenExpires: null,
        }
        });
    };

    res.clearCookie('token', {
        httpOnly: true,
        secure: env.APP_STAGE === 'production',
        sameSite: 'strict',
    });

    res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: env.APP_STAGE === 'production',
        sameSite: 'strict',
    });

    wideLogger.addCtx('logout_result', 'success');
    return res.status(200).json({
        status: 'success',
        message: "User logged out succesfully!",
    });
});

export const getCurrentUser = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
        wideLogger.addCtx('action', 'get_current_user');
        
        if (!req.user) {
            wideLogger.addCtx('get_user_result', 'unauthorized');
            throw new AppError('User not authenticated!', 401, 'UNAUTHORIZED');
        };

        const userId = req.user.id;
        wideLogger.addCtx('user_id', userId);

        // Try to get from cache first
        const cacheKey = cacheKeys.userMe(userId);
        const cached = await CacheService.get(cacheKey);
        if (cached) {
            wideLogger.addCtx('cache_hit', true);
            return res.status(200).json(cached);
        }

        const enrollments = await prisma.userCourse.findMany({
            where: { userId },
            select: {
                courseId: true,
                course: {
                    select: {
                        courseCode: true,
                        courseName: true,
                        level: true,
                        semester: true,
                    }
                }
            }
        });

        const courses = enrollments.map(e => ({
            courseId:   e.courseId,
            courseCode: e.course.courseCode,
            courseName: e.course.courseName,
            level:      e.course.level,
            semester:   e.course.semester,
        }));

        // Cache miss: fetch from database
        const user = await prisma.user.findUnique({
                where: { id: userId },
                select: {
                    id: true,
                    email: true,
                    fullName: true,
                    college: true,
                    level: true,
                    semester: true,
                    isProfileComplete: true,
                    isVerified: true,
                    isPremium: true,
                    premiumExpiry: true,
                    lastLogin: true,
                    createdAt: true,
                    faculty: {
                        select: { id: true, name: true }
                    },
                    program: {
                        select: { id: true, name: true }
                    }
                }
            });

        if (!user) {
            wideLogger.addCtx('get_user_result', 'user_not_found');
            throw new AppError('User not found!', 404, 'USER_NOT_FOUND');
        };
        wideLogger.addCtx('cache_hit', false);

        const result = {
            status: 'success',
            user,
            courses,
        };

        await CacheService.set(cacheKey, result, 600);
        wideLogger.addCtx('get_user_result', 'success');
        return res.status(200).json(result);
});