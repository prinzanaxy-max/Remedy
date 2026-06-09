import { env } from "../env.js";
import { prisma } from "../config/prisma.js";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { cloudflare } from "../config/cloudflare.js";
import { AppError } from "./AppError.js";

export const uploadToCloudflare = async(file: Express.Multer.File, userId: string) => {
    const fileExtension = file.mimetype.split('/')[1];
        const key = `file-upload/${userId}-${Date.now()}.${fileExtension}`;
        const photoUrl = `${env.CLOUDFLARE_R2_PUBLIC_URL}/${key}`;

        const upload = await cloudflare.send(
            new PutObjectCommand({
                Bucket: env.CLOUDFLARE_R2_BUCKET_NAME,
                Key: key,
                Body: file.buffer,
                ContentType: file.mimetype,
            }),
        );

        if(!upload) {
            throw new AppError("Failed to upload image to Cloudflare R2", 400, "UPLOAD_FAILED");
        };

        const uploadedFile = await prisma.upload.create({
            data: {
                userId: userId,
                url: photoUrl,
                publicId: key,
            }
        });

        if(!uploadedFile) {
            throw new AppError("Failed to save photo to database", 400, "UNSAVED_IN_DATABASE");
        };
        return {
            url: uploadedFile.url,
            key: uploadedFile.publicId,
        };
};