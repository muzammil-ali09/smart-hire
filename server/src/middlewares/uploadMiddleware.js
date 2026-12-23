import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import {
  ALLOWED_CV_EXTENSIONS,
  ALLOWED_CV_MIME_TYPES,
  ERROR_CODES,
} from '../utils/constants.js';

const storage = multer.memoryStorage();

function cvFileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_CV_EXTENSIONS.includes(ext)) {
    return cb(
      AppError.badRequest(
        'Only .pdf, .doc, and .docx files are allowed.',
        ERROR_CODES.INVALID_FILE
      )
    );
  }
  if (!ALLOWED_CV_MIME_TYPES.includes(file.mimetype)) {
    return cb(
      AppError.badRequest(
        'Invalid MIME type. Only PDF, DOC, and DOCX files are accepted.',
        ERROR_CODES.INVALID_FILE
      )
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
