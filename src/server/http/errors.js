class ApiError extends Error {
  constructor({ code, message, status = 500, retryable = false, requestId }) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
    this.requestId = requestId;
  }
}

function isApiError(error) {
  return error instanceof ApiError;
}

function publicError(error) {
  const safe = isApiError(error)
    ? error
    : new ApiError({
        code: 'internal_error',
        message: 'Something went wrong.',
        status: 500,
      });

  return {
    success: false,
    error: {
      code: safe.code,
      message: safe.message,
      ...(safe.retryable ? { retryable: true } : {}),
      ...(safe.requestId ? { requestId: safe.requestId } : {}),
    },
  };
}

module.exports = { ApiError, isApiError, publicError };
