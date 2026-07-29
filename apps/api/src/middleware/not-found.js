import { errorResponse } from '../utils/responses.js';

export function notFoundHandler(req, res) {
  return res.status(404).json(
    errorResponse({
      code: 'NOT_FOUND',
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    }),
  );
}
