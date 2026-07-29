export function successResponse(data = {}, meta = {}) {
  return {
    success: true,
    data,
    meta,
    error: null,
  };
}

export function errorResponse({ code, message, fieldErrors }) {
  return {
    success: false,
    data: null,
    meta: null,
    error: {
      code,
      message,
      ...(fieldErrors ? { fieldErrors } : {}),
    },
  };
}

export function validationErrorResponse(error) {
  return errorResponse({
    code: 'VALIDATION_ERROR',
    message: 'One or more fields are invalid.',
    fieldErrors: error.issues.map((issue) => ({
      field: issue.path.join('.'),
      code: issue.code,
      message: issue.message,
    })),
  });
}
