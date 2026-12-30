import { describe, it, expect, vi, beforeEach } from 'vitest';
import { z } from 'zod';
import multer from 'multer';
import mongoose from 'mongoose';

import { validate } from '../middlewares/validate.js';
import { errorHandler } from '../middlewares/errorHandler.js';
import { logger } from '../services/logger.service.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../utils/constants.js';
import {
  USER_ERROR_MESSAGES,
  getFileTooLargeMessage,
} from '../utils/userErrorMessages.js';

function createMockReq(overrides = {}) {
  return {
    id: 'req-test-123',
    method: 'POST',
    originalUrl: '/api/v1/test',
    headers: {},
    params: {},
    query: {},
    body: {},
    ...overrides,
  };
}

function createMockRes() {
  const res = {
    statusCode: 200,
    payload: null,
  };
  res.status = vi.fn((code) => {
    res.statusCode = code;
    return res;
  });
  res.json = vi.fn((body) => {
    res.payload = body;
    return res;
  });
  return res;
}

function runValidate(schemas, req) {
  return new Promise((resolve) => {
    const middleware = validate(schemas);
    middleware(req, {}, (err) => resolve(err));
  });
}

describe('validate middleware user-friendly error formatting', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns "Please enter all required fields." with friendly labels for missing required body fields', async () => {
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const schema = z
      .object({
        firstName: z.string().trim().min(1),
        email: z.string().trim().email(),
        password: z.string().min(8),
      })
      .strict();

    const req = createMockReq({ body: {} });
    const err = await runValidate({ body: schema }, req);

    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(err.message).toBe(USER_ERROR_MESSAGES.VALIDATION_REQUIRED);
    expect(err.details).toEqual([
      { field: 'firstName', label: 'First name', message: 'First name is required.' },
      { field: 'email', label: 'Email address', message: 'Email address is required.' },
      { field: 'password', label: 'Password', message: 'Password is required.' },
    ]);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy.mock.calls[0][0]).toMatchObject({
      requestId: 'req-test-123',
      target: 'body',
    });
  });

  it('filters out backend-only fields and strict unknown keys while keeping user-facing fields', async () => {
    vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const schema = z
      .object({
        coverLetter: z.string().max(10),
        cvFileKey: z.string().min(5),
        candidateProfileId: z.string().regex(/^[0-9a-fA-F]{24}$/),
        applicationId: z.string().regex(/^[0-9a-fA-F]{24}$/),
        jobId: z.string().regex(/^[0-9a-fA-F]{24}$/),
      })
      .strict();

    const req = createMockReq({
      body: {
        coverLetter: 'this cover letter is way too long',
        cvFileKey: 'bad',
        candidateProfileId: 'not-an-object-id',
        applicationId: 'not-an-object-id',
        jobId: 'not-an-object-id',
        internalSecretFlag: true,
      },
    });
    const err = await runValidate({ body: schema }, req);

    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe(USER_ERROR_MESSAGES.VALIDATION_INVALID);
    expect(err.details).toEqual([
      {
        field: 'coverLetter',
        label: 'Cover letter',
        message: 'Cover letter cannot exceed 10 characters.',
      },
    ]);
  });

  it('omits details entirely when only backend-only fields or unknown keys fail', async () => {
    vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const schema = z
      .object({
        cvFileKey: z.string().min(5),
        candidateProfileId: z.string().regex(/^[0-9a-fA-F]{24}$/),
      })
      .strict();

    const req = createMockReq({
      body: {
        cvFileKey: 'x',
        candidateProfileId: 'bad',
        unexpectedInternalKey: 'secret',
      },
    });
    const err = await runValidate({ body: schema }, req);

    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe(USER_ERROR_MESSAGES.VALIDATION_INVALID);
    expect(err.details).toBeUndefined();
  });

  it('returns 404 "Record not found." for invalid params ID without leaking params.id', async () => {
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const paramsSchema = z.object({
      id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid job ID'),
    });

    const req = createMockReq({ params: { id: 'not-a-valid-id' } });
    const err = await runValidate({ params: paramsSchema }, req);

    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(404);
    expect(err.code).toBe(ERROR_CODES.NOT_FOUND);
    expect(err.message).toBe(USER_ERROR_MESSAGES.NOT_FOUND);
    expect(err.details).toBeUndefined();
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('returns 400 generic message for invalid query parameters without leaking internal schema names', async () => {
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const querySchema = z.object({
      page: z.coerce.number().int().positive(),
      limit: z.coerce.number().int().positive().max(100),
    });

    const req = createMockReq({ query: { page: '-5', limit: '999' } });
    const err = await runValidate({ query: querySchema }, req);

    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe(USER_ERROR_MESSAGES.QUERY_INVALID);
    expect(err.details).toBeUndefined();
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('returns 400 (not 404) for a non-ID route param with an enum validation error', async () => {
    vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const paramsSchema = z.object({
      provider: z.enum(['google', 'microsoft']),
    });

    const req = createMockReq({ params: { provider: 'invalid-value' } });
    const err = await runValidate({ params: paramsSchema }, req);

    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(err.message).toBe(USER_ERROR_MESSAGES.VALIDATION_INVALID);
    expect(err.details).toBeUndefined();
  });

  it('exposes hiringManagerId as a user-facing field with friendly label and message', async () => {
    vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const schema = z.object({
      hiringManagerId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid hiringManagerId'),
    });

    const req = createMockReq({ body: { hiringManagerId: 'bad-id' } });
    const err = await runValidate({ body: schema }, req);

    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(400);
    expect(err.details).toEqual([
      {
        field: 'hiringManagerId',
        label: 'Hiring manager',
        message: 'Please enter a valid hiring manager.',
      },
    ]);
  });
});

describe('errorHandler middleware sanitization and logging', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('hides raw unhandled 500 error messages and logs technical details with requestId', () => {
    const errorSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
    const req = createMockReq();
    const res = createMockRes();
    const rawErr = new Error('ECONNREFUSED mongodb://secret-user:secret-pass@cluster0');

    errorHandler(rawErr, req, res, () => {});

    expect(res.statusCode).toBe(500);
    expect(res.payload).toEqual({
      success: false,
      error: {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: USER_ERROR_MESSAGES.INTERNAL_ERROR,
        requestId: 'req-test-123',
      },
    });
    expect(JSON.stringify(res.payload)).not.toContain('mongodb://');
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.mock.calls[0][0]).toMatchObject({
      requestId: 'req-test-123',
    });
  });

  it('sanitizes internal AppError 500 and AI error codes to canonical user-friendly messages', () => {
    vi.spyOn(logger, 'error').mockImplementation(() => {});
    const req = createMockReq();

    const res500 = createMockRes();
    errorHandler(
      AppError.internal('Could not retrieve CV from S3 bucket private-prod'),
      req,
      res500,
      () => {}
    );
    expect(res500.statusCode).toBe(500);
    expect(res500.payload.error.message).toBe(USER_ERROR_MESSAGES.INTERNAL_ERROR);

    const resAi = createMockRes();
    errorHandler(
      new AppError('AI returned malformed JSON output.', {
        statusCode: 502,
        code: ERROR_CODES.AI_PROVIDER_ERROR,
      }),
      req,
      resAi,
      () => {}
    );
    expect(resAi.statusCode).toBe(502);
    expect(resAi.payload.error.message).toBe(USER_ERROR_MESSAGES.AI_PROVIDER_ERROR);

    const res502 = createMockRes();
    errorHandler(
      new AppError('Upstream SMTP gateway timed out at smtp.internal:587', {
        statusCode: 502,
        code: 'UPSTREAM_ERROR',
      }),
      req,
      res502,
      () => {}
    );
    expect(res502.statusCode).toBe(502);
    expect(res502.payload.error.message).toBe(USER_ERROR_MESSAGES.INTERNAL_ERROR);
    expect(JSON.stringify(res502.payload)).not.toContain('smtp.internal');

    const res503 = createMockRes();
    errorHandler(
      new AppError('Storage backend offline: r2-eu-west', {
        statusCode: 503,
        code: 'SERVICE_UNAVAILABLE',
      }),
      req,
      res503,
      () => {}
    );
    expect(res503.statusCode).toBe(503);
    expect(res503.payload.error.message).toBe(USER_ERROR_MESSAGES.INTERNAL_ERROR);
    expect(JSON.stringify(res503.payload)).not.toContain('r2-eu-west');
  });

  it('sanitizes REFRESH_TOKEN_INVALID errors to session expired message and logs reason server-side', () => {
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const req = createMockReq();
    const res = createMockRes();

    errorHandler(
      AppError.unauthorized(
        'Refresh token reuse detected. Please sign in again.',
        ERROR_CODES.REFRESH_TOKEN_INVALID
      ),
      req,
      res,
      () => {}
    );

    expect(res.statusCode).toBe(401);
    expect(res.payload).toEqual({
      success: false,
      error: {
        code: ERROR_CODES.REFRESH_TOKEN_INVALID,
        message: USER_ERROR_MESSAGES.REFRESH_TOKEN_INVALID,
        requestId: 'req-test-123',
      },
    });
    expect(JSON.stringify(res.payload)).not.toMatch(/refresh token/i);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy.mock.calls[0][0]).toMatchObject({
      requestId: 'req-test-123',
      reason: 'Refresh token reuse detected. Please sign in again.',
    });
  });

  it('maps Mongoose CastError on _id to 404 "Record not found." and non-ID CastError to 400 generic message', () => {
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const req = createMockReq();

    const resId = createMockRes();
    const idCastErr = new mongoose.Error.CastError('ObjectId', 'bad-id', '_id');
    errorHandler(idCastErr, req, resId, () => {});
    expect(resId.statusCode).toBe(404);
    expect(resId.payload.error.code).toBe(ERROR_CODES.NOT_FOUND);
    expect(resId.payload.error.message).toBe(USER_ERROR_MESSAGES.NOT_FOUND);
    expect(JSON.stringify(resId.payload)).not.toContain('_id');

    const resOther = createMockRes();
    const otherCastErr = new mongoose.Error.CastError('Number', 'abc', 'openings');
    errorHandler(otherCastErr, req, resOther, () => {});
    expect(resOther.statusCode).toBe(400);
    expect(resOther.payload.error.message).toBe(USER_ERROR_MESSAGES.INTERNAL_ERROR);
    expect(JSON.stringify(resOther.payload)).not.toContain('openings');
    expect(warnSpy).toHaveBeenCalledTimes(2);
  });

  it('maps MongoDB duplicate key (11000) errors cleanly without exposing index names', () => {
    vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const req = createMockReq();

    const resEmail = createMockRes();
    errorHandler({ code: 11000, keyPattern: { email: 1 } }, req, resEmail, () => {});
    expect(resEmail.statusCode).toBe(409);
    expect(resEmail.payload.error.message).toBe(
      'An account with this email address already exists.'
    );

    const resApp = createMockRes();
    errorHandler(
      { code: 11000, keyPattern: { jobId: 1, candidateId: 1 } },
      req,
      resApp,
      () => {}
    );
    expect(resApp.statusCode).toBe(409);
    expect(resApp.payload.error.message).toBe('You have already applied for this job.');

    const resSlug = createMockRes();
    errorHandler({ code: 11000, keyPattern: { slug: 1 } }, req, resSlug, () => {});
    expect(resSlug.statusCode).toBe(409);
    expect(resSlug.payload.error.message).toBe('A job with this title already exists.');

    const resGeneric = createMockRes();
    errorHandler(
      { code: 11000, keyPattern: { internalKey_1: 1 } },
      req,
      resGeneric,
      () => {}
    );
    expect(resGeneric.statusCode).toBe(409);
    expect(resGeneric.payload.error.message).toBe(USER_ERROR_MESSAGES.DUPLICATE_RESOURCE);
  });

  it('maps MulterError cleanly for size limit and unexpected files', () => {
    vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const req = createMockReq();

    const resSize = createMockRes();
    errorHandler(new multer.MulterError('LIMIT_FILE_SIZE'), req, resSize, () => {});
    expect(resSize.statusCode).toBe(413);
    expect(resSize.payload.error.code).toBe(ERROR_CODES.FILE_TOO_LARGE);
    expect(resSize.payload.error.message).toBe(getFileTooLargeMessage());

    const resOther = createMockRes();
    errorHandler(
      new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'avatar'),
      req,
      resOther,
      () => {}
    );
    expect(resOther.statusCode).toBe(400);
    expect(resOther.payload.error.code).toBe(ERROR_CODES.INVALID_FILE);
    expect(resOther.payload.error.message).toBe(USER_ERROR_MESSAGES.INVALID_FILE);
  });

  it('maps CORS errors and malformed JSON parse errors cleanly', () => {
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const req = createMockReq({ headers: { origin: 'https://evil.example' } });

    const resCors = createMockRes();
    const corsErr = new Error('Origin not allowed by CORS');
    corsErr.statusCode = 403;
    errorHandler(corsErr, req, resCors, () => {});
    expect(resCors.statusCode).toBe(403);
    expect(resCors.payload.error.code).toBe(ERROR_CODES.FORBIDDEN);
    expect(resCors.payload.error.message).toBe(USER_ERROR_MESSAGES.FORBIDDEN);
    expect(JSON.stringify(resCors.payload)).not.toContain('CORS');

    const resJson = createMockRes();
    const jsonErr = new SyntaxError('Unexpected token } in JSON at position 12');
    jsonErr.type = 'entity.parse.failed';
    errorHandler(jsonErr, req, resJson, () => {});
    expect(resJson.statusCode).toBe(400);
    expect(resJson.payload.error.message).toBe(USER_ERROR_MESSAGES.INTERNAL_ERROR);
    expect(JSON.stringify(resJson.payload)).not.toContain('JSON');

    const resTooLarge = createMockRes();
    const tooLargeErr = new Error('request entity too large');
    tooLargeErr.type = 'entity.too.large';
    errorHandler(tooLargeErr, req, resTooLarge, () => {});
    expect(resTooLarge.statusCode).toBe(413);
    expect(resTooLarge.payload.error.message).toBe(USER_ERROR_MESSAGES.INTERNAL_ERROR);
    expect(JSON.stringify(resTooLarge.payload)).not.toContain('entity');
    expect(warnSpy).toHaveBeenCalledTimes(3);
  });

  it('maps Mongoose ValidationError without exposing internal fields or "Database validation failed"', () => {
    vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const req = createMockReq();
    const res = createMockRes();

    const validationErr = new mongoose.Error.ValidationError();
    validationErr.addError(
      'title',
      new mongoose.Error.ValidatorError({
        path: 'title',
        type: 'required',
        message: 'Path `title` is required.',
      })
    );
    validationErr.addError(
      'passwordHash',
      new mongoose.Error.ValidatorError({
        path: 'passwordHash',
        type: 'required',
        message: 'Path `passwordHash` is required.',
      })
    );

    errorHandler(validationErr, req, res, () => {});

    expect(res.statusCode).toBe(400);
    expect(res.payload.error.message).toBe(USER_ERROR_MESSAGES.VALIDATION_REQUIRED);
    expect(res.payload.error.details).toEqual([
      { field: 'title', label: 'Job title', message: 'Job title is required.' },
    ]);
    expect(JSON.stringify(res.payload)).not.toContain('passwordHash');
    expect(JSON.stringify(res.payload)).not.toContain('Database validation failed');
  });
});
