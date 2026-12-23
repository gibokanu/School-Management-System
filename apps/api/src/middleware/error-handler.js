import { ZodError } from 'zod';

import { errorResponse, validationErrorResponse } from '../utils/responses.js';

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ZodError) {
    return res.status(422).json(validationErrorResponse(error));
  }

  if (error.code === 'P2002') {
    return res.status(409).json(
      errorResponse({
        code: 'DUPLICATE_RECORD',
        message: 'A record with the same unique values already exists.',
      }),
    );
  }

  const statusCode = error.statusCode ?? 500;
  return res.status(statusCode).json(
    errorResponse({
      code: error.statusCode ? error.code : 'INTERNAL_SERVER_ERROR',
      message: statusCode === 500 ? 'An unexpected error occurred.' : error.message,
    }),
  );
}
