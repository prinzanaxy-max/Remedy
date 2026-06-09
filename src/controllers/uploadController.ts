import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { prisma } from "../config/prisma.js";
import { cloudflare } from "../config/cloudflare.js";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { env } from "../env.js";
import { uploadToCloudflare } from "../utils/uploadToClouflare.js";
import { catchAsync } from "../utils/catchAsync.js";
import { AppError } from "../utils/AppError.js";

export const uploadSingleFile = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
        const userId = req.user?.id;
        const file = req.file;

        if(!file) {
            throw new AppError("Please provide a file!", 400, 'FAIL');
        };

        if(!userId) {
            throw new AppError("Please provide a file!", 401, 'UNAUTHORIZED');
        };

        const url = await uploadToCloudflare(file, userId);

        return res.status(201).json({
            status: 'success',
            message: "File uploaded successfully!",
            url: url,
        });
});

export const uploadManyFiles = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
        const userId = req.user?.id;
        const files = req.files as Express.Multer.File[];

        if(!userId) {
            throw new AppError("Please provide a file!", 401, 'UNAUTHORIZED');
        };

        if (!files || files.length === 0) {
            throw new AppError('Please provide files!', 400, 'NO_FILES')
        };
        const urls: { url: string, key: string }[] = [];

        for(const file of files) {
            const url = await uploadToCloudflare(file, userId);
            urls.push(url);
        };

        return res.status(201).json({
            status: 'success',
            message: "Files uploaded successfully!",
            url: urls,
        });
});

// Delete Single File
export const deleteSingleFile = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
        const userId = req.user?.id;
        const { url, key } = req.body;

        if(!userId) {
            throw new AppError("User not authorized!", 401, 'UNAUTHORIZED');
        };

        const userFile = await prisma.upload.findUnique({
            where: { 
                url: url,
                publicId: key,
            },
        });

        if(!userFile){
            throw new AppError("File upload not found!!", 404, 'FILE_NOT_FOUND');
        };

        if(!userFile?.publicId){
            throw new AppError("File public Id not found!!", 404, 'FILE_NOT_FOUND');
        };

        const deletedFile = await cloudflare.send(
            new DeleteObjectCommand({
                Bucket: env.CLOUDFLARE_R2_BUCKET_NAME,
                Key: userFile.publicId
            })
        );

        if(!deletedFile) {
            throw new AppError("ailed to delete file from storage!", 500, 'SERVER_ERROR');
        };

        await prisma.upload.delete({
            where: {
                url: url,
            },
        });

        return res.status(200).json({
            status: 'success',
            message: "File deleted successfully!"
        });
});

// Delete Many File
export const deleteManyFiles = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
        const userId = req.user?.id;
        const urls: string[] = req.body;

        if(!userId) {
            throw new AppError("User not authorized!", 401, 'UNAUTHORIZED');
        };

        let userFiles = await prisma.upload.findMany({
            where: {
                userId: userId,
            },
        });

        if(!userFiles){
            throw new AppError("User has no files uploaded!", 404, 'FILE_NOT_FOUND');
        };

        const filesForDeletion = userFiles.filter(file => {
            urls.map(url => {
                file.publicId === url;
            });
        });

        if(!filesForDeletion){
            throw new AppError("Files uploads!", 404, 'FILE_NOT_FOUND');
        };

        let deletedFiles;
        for(const file of filesForDeletion) {
            deletedFiles = await cloudflare.send(
                new DeleteObjectCommand({
                    Bucket: env.CLOUDFLARE_R2_BUCKET_NAME,
                    Key: file.publicId,
                }),
            );
        };

        if(!deletedFiles) {
            throw new AppError("Failed to delete files from Cloudfalre!", 500, 'SERVER_ERROR');
        };

        for(const file of filesForDeletion) {
            await prisma.upload.delete({
                where: {
                    url: file.url,
                    publicId: file.publicId,
                },
            });
        };

        return res.status(200).json({
            status: 'success',
            message: "Files deleted successfully!"
        });
});

// Get All Files
export const getAllFiles = catchAsync(async(req: AuthenticatedRequest, res: Response) => {
        const userId = req.user?.id;
        const { chatId } = req.params as { chatId: string};

        if(!userId) {
            throw new AppError("User not authorized!", 401, 'UNAUTHORIZED');
        };

        if(!chatId){
            throw new AppError("Chat Id must provided!", 400, 'MISSING_FILEDS');
        };

        const chat = await prisma.chat.findUnique({
            where : {
                id: chatId
            },
        });

        if(!chat){
            throw new AppError("Chat not found!", 404, 'CHAT_NOT_FOOUND');
        };

        let userFiles = await prisma.upload.findMany({
            where: {
                userId: userId,
            },
        });

        if(userFiles.length === 0){
            return res.status(200).json({
                status: 'success',
                message: 'User has no file upload history!'
            });
        };

        const result = userFiles.map(file => {
            return {
                url: file.url,
                fileName: file.fileName,
            };
        });

        return res.status(200).json({
            status: 'success',
            result,
        });
});