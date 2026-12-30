import { describe, it, expect } from 'vitest';
import {
  USER_ERROR_MESSAGES,
  getUserFriendlyError,
  mapFieldErrors,
  humanizeFieldLabel,
  looksTechnical,
} from '../utils/errorMessages';
import { extractApiError } from '../api/axiosInstance';

describe('errorMessages utility', () => {
  it('detects raw technical error strings with looksTechnical', () => {
    expect(looksTechnical('Network Error')).toBe(true);
    expect(looksTechnical('Request failed with status code 500')).toBe(true);
    expect(looksTechnical('timeout of 30000ms exceeded')).toBe(true);
    expect(looksTechnical('CastError: Cast to ObjectId failed')).toBe(true);
    expect(looksTechnical('MongoServerError: E11000 duplicate key')).toBe(true);
    expect(looksTechnical('TypeError: Cannot read properties of undefined')).toBe(true);
    expect(looksTechnical('SyntaxError: Unexpected token < in JSON at position 0')).toBe(true);
    expect(looksTechnical('Please enter a valid email address.')).toBe(false);
    expect(looksTechnical('Invalid email or password.')).toBe(false);
    expect(looksTechnical('Tell us about your preferred tech stack.')).toBe(false);
    expect(looksTechnical('at fetchUser (src/api/users.js:12:5)')).toBe(true);
    expect(looksTechnical('Unhandled stack trace in handler')).toBe(true);
  });

  it('maps REFRESH_TOKEN_INVALID to SESSION_EXPIRED message', () => {
    const refreshErr = {
      response: {
        status: 401,
        data: {
          error: {
            code: 'REFRESH_TOKEN_INVALID',
            message: 'Refresh token invalid or expired',
          },
        },
      },
    };
    expect(getUserFriendlyError(refreshErr).message).toBe(USER_ERROR_MESSAGES.SESSION_EXPIRED);
  });

  it('preserves AI_QUOTA_EXCEEDED on HTTP 429', () => {
    const quota429 = {
      response: {
        status: 429,
        data: {
          error: {
            code: 'AI_QUOTA_EXCEEDED',
            message:
              'AI features are temporarily unavailable. Please try again later or continue manually.',
          },
        },
      },
    };
    expect(getUserFriendlyError(quota429).message).toBe(
      'AI features are temporarily unavailable. Please try again later or continue manually.'
    );

    const generic429 = {
      response: {
        status: 429,
        data: { error: { code: 'RATE_LIMITED', message: 'Too many requests' } },
      },
    };
    expect(getUserFriendlyError(generic429).message).toBe(USER_ERROR_MESSAGES.RATE_LIMITED);
  });

  it('humanizes nested resume field paths cleanly', () => {
    expect(humanizeFieldLabel('education.0.institution')).toBe('Institution');
    expect(humanizeFieldLabel('parsedResume.education.0.institution')).toBe('Institution');
    expect(humanizeFieldLabel('experience.1.company')).toBe('Company');
  });

  it('maps network and timeout errors to friendly messages', () => {
    const networkErr = { message: 'Network Error', code: 'ERR_NETWORK' };
    expect(getUserFriendlyError(networkErr).message).toBe(USER_ERROR_MESSAGES.NETWORK);

    const noResponseErr = { message: 'ECONNREFUSED 127.0.0.1:5000' };
    expect(getUserFriendlyError(noResponseErr).message).toBe(USER_ERROR_MESSAGES.NETWORK);

    const timeoutErr = { code: 'ECONNABORTED', message: 'timeout of 30000ms exceeded' };
    expect(getUserFriendlyError(timeoutErr).message).toBe(USER_ERROR_MESSAGES.TIMEOUT);
  });

  it('never leaks raw 500 technical errors and supports contextual action fallbacks', () => {
    const serverErr = {
      response: {
        status: 500,
        data: {
          error: {
            code: 'INTERNAL_ERROR',
            message: 'MongoServerError: E11000 at Object.save stack trace',
          },
        },
      },
    };

    expect(getUserFriendlyError(serverErr).message).toBe(USER_ERROR_MESSAGES.GENERIC);
    expect(getUserFriendlyError(serverErr, { action: 'save' }).message).toBe(
      USER_ERROR_MESSAGES.SAVE_FAILED
    );
    expect(getUserFriendlyError(serverErr, { action: 'delete' }).message).toBe(
      USER_ERROR_MESSAGES.DELETE_FAILED
    );
  });

  it('preserves safe friendly AI errors on 5xx responses', () => {
    const aiErr = {
      response: {
        status: 503,
        data: {
          error: {
            code: 'AI_QUOTA_EXCEEDED',
            message: 'AI quota reached for today. Please try again later.',
          },
        },
      },
    };

    expect(getUserFriendlyError(aiErr).message).toBe(
      'AI quota reached for today. Please try again later.'
    );
  });

  it('maps 403 and 404 responses to clear friendly messages', () => {
    const forbiddenErr = {
      response: {
        status: 403,
        data: { error: { code: 'FORBIDDEN', message: 'Forbidden' } },
      },
    };
    expect(getUserFriendlyError(forbiddenErr).message).toBe(USER_ERROR_MESSAGES.FORBIDDEN);

    const notFoundErr = {
      response: {
        status: 404,
        data: { error: { code: 'NOT_FOUND', message: 'Job 507f1f77bcf86cd799439011 not found' } },
      },
    };
    expect(getUserFriendlyError(notFoundErr).message).toBe(USER_ERROR_MESSAGES.NOT_FOUND);
  });

  it('maps validation details to fieldErrors and list while filtering internal fields', () => {
    const { fieldErrors, list } = mapFieldErrors([
      { field: 'email', label: 'Email address', message: 'Please enter a valid email address.' },
      { field: 'firstName', message: 'First name is required.' },
      { field: 'params.id', message: 'Invalid ObjectId' },
      { field: 'cvFileKey', message: 'Internal key missing' },
      { field: '_id', message: 'CastError' },
      { field: 'query.page', message: 'Must be positive integer' },
      { field: 'passwordHash', message: 'Required' },
      { field: 'fileKey', message: 'Internal file key missing' },
      { field: 'token', message: 'Token invalid' },
      { field: 'recruiterId', message: 'Invalid ObjectId' },
      { field: 'hiringManagerId', message: 'Please select a valid hiring manager.' },
      { field: 'body', message: 'Invalid payload' },
    ]);

    expect(fieldErrors).toEqual({
      email: 'Please enter a valid email address.',
      firstName: 'First name is required.',
      hiringManagerId: 'Please select a valid hiring manager.',
    });
    expect(list).toEqual([
      {
        field: 'email',
        label: 'Email address',
        message: 'Please enter a valid email address.',
      },
      {
        field: 'firstName',
        label: 'First name',
        message: 'First name is required.',
      },
      {
        field: 'hiringManagerId',
        label: 'Hiring manager',
        message: 'Please select a valid hiring manager.',
      },
    ]);
  });

  it('returns validation summary, fieldErrors, and details via extractApiError', () => {
    const validationErr = {
      response: {
        status: 400,
        data: {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Please enter all required fields.',
            details: [
              { field: 'title', label: 'Job title', message: 'Job title is required.' },
              { field: 'params.jobId', message: 'Invalid id format' },
            ],
          },
        },
      },
    };

    const result = extractApiError(validationErr, { action: 'save' });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.message).toBe('Please enter all required fields.');
    expect(result.fieldErrors).toEqual({ title: 'Job title is required.' });
    expect(result.details).toEqual([
      { field: 'title', label: 'Job title', message: 'Job title is required.' },
    ]);
    expect(result.status).toBe(400);
  });

  it('extractApiError remains backwards-compatible with string fallback argument', () => {
    const err = {
      response: {
        status: 500,
        data: { error: { message: 'Request failed with status code 500' } },
      },
    };
    expect(extractApiError(err, 'Unable to load records.').message).toBe('Unable to load records.');
  });
});
