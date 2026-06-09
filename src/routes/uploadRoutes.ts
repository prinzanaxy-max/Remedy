import { Router, type RequestHandler } from "express";
import { deleteManyFiles, deleteSingleFile, getAllFiles, uploadManyFiles, uploadSingleFile } from "../controllers/uploadController.js";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { upload } from "../config/upload.js";

const router = Router();

router.get('/files/:chatId',
    authenticateToken as RequestHandler,
    getAllFiles as RequestHandler
);

router.post('/single-file',
    authenticateToken as RequestHandler,
    upload.single('file'),
    uploadSingleFile as RequestHandler
);

router.post('/many-files',
    authenticateToken as RequestHandler,
    upload.array('files', 10),
    uploadManyFiles as RequestHandler
);

router.post('/delete-file',
    authenticateToken as RequestHandler,
    deleteSingleFile as RequestHandler
);

router.post('/delete-many-files',
    authenticateToken as RequestHandler,
    deleteManyFiles as RequestHandler
);

export default router;