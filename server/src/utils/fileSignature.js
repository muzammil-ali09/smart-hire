import path from 'node:path';
import AdmZip from 'adm-zip';
import { ALLOWED_CV_EXTENSIONS, ALLOWED_CV_MIME_TYPES } from './constants.js';

const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
const DOC_MAGIC = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]); // OLE2 CFB
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // PK\x03\x04

export function sanitizeFilename(originalName) {
  const base = path.basename(String(originalName || 'resume.pdf'));
  const cleaned = base
    .replace(/[^\w.\- ]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/\.{2,}/g, '.')
    .slice(0, 120);
  return cleaned || 'resume.pdf';
}

export function detectFileSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8) {
    return null;
  }

  if (buffer.subarray(0, 5).equals(PDF_MAGIC)) {
    return {
      ext: '.pdf',
      mimeType: 'application/pdf',
    };
  }

  if (buffer.subarray(0, 8).equals(DOC_MAGIC)) {
    return {
      ext: '.doc',
      mimeType: 'application/msword',
    };
  }

  if (buffer.subarray(0, 4).equals(ZIP_MAGIC)) {
    try {
      const zip = new AdmZip(buffer);
      const entryNames = new Set(zip.getEntries().map((entry) => entry.entryName));
      if (
        entryNames.has('[Content_Types].xml') &&
        entryNames.has('word/document.xml')
      ) {
        return {
          ext: '.docx',
          mimeType:
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function validateCvBuffer({ buffer, originalName, declaredMimeType, maxSizeBytes }) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { valid: false, reason: 'EMPTY_FILE', message: 'Uploaded file is empty.' };
  }

  if (buffer.length > maxSizeBytes) {
    return {
      valid: false,
      reason: 'FILE_TOO_LARGE',
      message: `File exceeds the maximum allowed size of ${Math.round(maxSizeBytes / (1024 * 1024))} MB.`,
    };
  }

  const sanitizedName = sanitizeFilename(originalName);
  const ext = path.extname(sanitizedName).toLowerCase();

  if (!ALLOWED_CV_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      reason: 'INVALID_EXTENSION',
      message: 'Only .pdf, .doc, and .docx files are allowed.',
    };
  }

  if (!ALLOWED_CV_MIME_TYPES.includes(declaredMimeType)) {
    return {
      valid: false,
      reason: 'INVALID_MIME',
      message: 'Unsupported MIME type. Only PDF, DOC, and DOCX files are accepted.',
    };
  }

  const detected = detectFileSignature(buffer);
  if (!detected) {
    return {
      valid: false,
      reason: 'INVALID_SIGNATURE',
      message: 'File content does not match a valid PDF, DOC, or DOCX signature.',
    };
  }

  if (detected.ext !== ext || detected.mimeType !== declaredMimeType) {
    return {
      valid: false,
      reason: 'SIGNATURE_MISMATCH',
      message: 'File extension or MIME type does not match actual file content.',
    };
  }

  return {
    valid: true,
    ext: detected.ext,
    mimeType: detected.mimeType,
    sanitizedName,
    sizeBytes: buffer.length,
  };
}
