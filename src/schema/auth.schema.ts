import { z } from 'zod';

export const registerSchema = z.object({
    email: z.email("Invalid email address"),
    password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain uppercase letter")
    .regex(/[0-9]/, "Password must contain a number"),
    turnstileToken: z.string().min(1, 'Turnstile token is required')
});

export const completeProfileSchema = z.object({
    fullName: z.string(),
    college: z.string().default("College Of Humanities And Social Sciences"),
    faculty: z.string(),
    program: z.string(),
    semester: z.enum(["Semester 1", "Semester 2"]).default("Semester 1"),
    level: z.enum(["Level 100", "Level 200", "Level 300", "Level 400"]).default("Level 100"),
}).refine((data) => data.fullName.trim().split(' ').length >=2, {
    message: 'Please provide your full name (first and last name)!',
    path: ["fullName"]
}); 

export const loginSchema = z.object({
    email: z.email(),
    password: z.string().min(1, "Password is required!"),
});

export const refreshTokenSchema = z.object({
    refreshToken: z.string().min(32, "Token must be at least 32 characters").optional()
})

export const forgotPasswordSchema = z.object({
    email: z.email('Invalid email adress!'),
});

export const resetPasswordSchema = z.object({
    token: z.string(),
    newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain uppercase letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

export const verifyEmailSchema = z.object({
    email: z.email("Invalid email address!"),
    otp: z.string().regex(/^\d{6}$/, "OTP must be exactly 6 digits")
});

export const enrollSocialSciencesSchema = z.object({
    selectedCourses: z.array(z.string()).min(1, "At least one course must be selected")
});