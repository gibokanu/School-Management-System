import { ZodError } from 'zod';

import { errorResponse, validationErrorResponse } from '../utils/responses.js';

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ZodError) {
    return res.status(422).json(validationErrorResponse(error));
  }

  const statusCode = error.statusCode ?? 500;
  return res.status(statusCode).json(
    errorResponse({
      code: error.code ?? 'INTERNAL_SERVER_ERROR',
      message: statusCode === 500 ? 'An unexpected error occurred.' : error.message,
    }),
  );
}
