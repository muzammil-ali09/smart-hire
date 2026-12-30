import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import {
  ALLOWED_CV_EXTENSIONS,
  ALLOWED_CV_MIME_TYPES,
  ERROR_CODES,
} from '../utils/constants.js';
import { USER_ERROR_MESSAGES } from '../utils/userErrorMessages.js';

const storage = multer.memoryStorage();

function cvFileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_CV_EXTENSIONS.includes(ext)) {
    return cb(
      AppError.badRequest(USER_ERROR_MESSAGES.INVALID_FILE, ERROR_CODES.INVALID_FILE)
    );
  }
  if (!ALLOWED_CV_MIME_TYPES.includes(file.mimetype)) {
    return cb(
      AppError.badRequest(USER_ERROR_MESSAGES.INVALID_FILE, ERROR_CODES.INVALID_FILE)
    );
  }
  return cb(null, true);
}

export const cvUploadMiddleware = multer({
  storage,
  limits: {
    fileSize: env.cvMaxSizeBytes,
    files: 1,
  },
  fileFilter: cvFileFilter,
}).single('cv');
