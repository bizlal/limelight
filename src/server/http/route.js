const { Buffer } = require('node:buffer');
const { authenticateRequest } = require('../auth/firebase');
const { ApiError, isApiError, publicError } = require('./errors');

const DEFAULT_BODY_LIMIT = 32 * 1024;

function setResponseHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

function readJsonObject(req, maximumBytes = DEFAULT_BODY_LIMIT) {
  const body = req.body;
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError({
      code: 'invalid_request',
      message: 'A JSON object is required.',
      status: 400,
    });
  }

  let encoded;
  try {
    encoded = JSON.stringify(body);
  } catch (_) {
    throw new ApiError({
      code: 'invalid_request',
      message: 'The request body is invalid.',
      status: 400,
    });
  }
  if (Buffer.byteLength(encoded, 'utf8') > maximumBytes) {
    throw new ApiError({
      code: 'request_too_large',
      message: 'The request body is too large.',
      status: 413,
    });
  }
  return body;
}

function createApiRoute({
  methods,
  requireAuth = false,
  bodyLimit = DEFAULT_BODY_LIMIT,
  handler,
}) {
  const allowed = new Set(methods.map((method) => method.toUpperCase()));

  return async function apiRoute(req, res) {
    setResponseHeaders(res);
    const method = String(req.method || '').toUpperCase();
    if (!allowed.has(method)) {
      res.setHeader('Allow', [...allowed].join(', '));
      return res.status(405).json(
        publicError(
          new ApiError({
            code: 'method_not_allowed',
            message: 'Method not allowed.',
            status: 405,
          })
        )
      );
    }

    try {
      const identity = requireAuth ? await authenticateRequest(req) : null;
      const body = ['POST', 'PUT', 'PATCH'].includes(method)
        ? readJsonObject(req, bodyLimit)
        : null;
      const result = await handler({ req, res, method, body, identity });
      if (res.writableEnded) return undefined;
      const status = result?.status || 200;
      if (result?.headers) {
        for (const [name, value] of Object.entries(result.headers)) {
          res.setHeader(name, value);
        }
      }
      return res.status(status).json(result?.body ?? result);
    } catch (error) {
      if (!isApiError(error)) {
        // Never log request bodies, credentials, upstream payloads, or raw
        // exceptions from identity/media services.
        console.error('api_route_failed', {
          route: req.url?.split('?')[0],
          method,
          errorType: error?.constructor?.name || 'UnknownError',
        });
      }
      const safe = isApiError(error)
        ? error
        : new ApiError({
            code: 'internal_error',
            message: 'Something went wrong.',
            status: 500,
          });
      return res.status(safe.status).json(publicError(safe));
    }
  };
}

module.exports = { createApiRoute, readJsonObject };
