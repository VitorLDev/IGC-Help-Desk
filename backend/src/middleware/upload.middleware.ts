import multer from 'multer';
import type { NextFunction, Request, Response } from 'express';
import { config } from '../config';
import { AppError } from './error.middleware';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.upload.maxFileSize,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!config.upload.allowedMimeTypes.includes(file.mimetype)) {
      return callback(new AppError(415, 'Tipo de arquivo não permitido'));
    }
    return callback(null, true);
  },
});

export function uploadSingleAttachment(req: Request, res: Response, next: NextFunction) {
  upload.single('file')(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return next(new AppError(status, error.message));
    }
    if (error) return next(error);
    return next();
  });
}
