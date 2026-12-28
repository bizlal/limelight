const { ApiError } = require('../http/errors');
const { catalogSupabaseConfig, limelightSupabaseConfig } = require('./config');

const MAX_RESPONSE_BYTES = 4 * 1024 * 1024;
const FUNCTIONS = new Set([
  'apple-music-search',
  'apple-music-share',
  'direct-media-v1',
]);
const RPCS = new Set([
  'discovery_nearby_feed_page',
  'ensure_uploaded_track_shared',
  'publish_share_to_nearby',
]);
const RESOURCES = new Set([
  'feed_items',
  'follows',
  'profiles',
  'release_contributors',
]);

function requestTimeoutMs() {
  const configured = Number(process.env.LIMELIGHT_EDGE_TIMEOUT_MS);
  if (!Number.isFinite(configured)) return 20_000;
  return Math.max(1_000, Math.min(30_000, Math.floor(configured)));
}

async function boundedJson(response) {
  const declared = Number(response.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_RESPONSE_BYTES) {
    throw serviceUnavailable();
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.byteLength > MAX_RESPONSE_BYTES) throw serviceUnavailable();
  if (bytes.byteLength === 0) return null;
  try {
    return JSON.parse(bytes.toString('utf8'));
  } catch (_) {
    throw serviceUnavailable();
  }
}

function safeRequestId(value) {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value
    )
    ? value
    : undefined;
}

function safeRemoteCode(payload) {
  const candidate =
    payload && typeof payload === 'object' && !Array.isArray(payload)
      ? typeof payload.error === 'object' && payload.error
        ? payload.error.code
        : payload.code
      : null;
  return typeof candidate === 'string' &&
    /^[a-z][a-z0-9_]{0,63}$/.test(candidate)
    ? candidate
    : null;
}

function serviceUnavailable() {
  return new ApiError({
    code: 'service_unavailable',
    message: 'The music service is temporarily unavailable.',
    status: 503,
    retryable: true,
  });
}

function legacyAnonBearer(key) {
  const parts = key.split('.');
  if (parts.length !== 3) return null;
  try {
    const claims = JSON.parse(
      Buffer.from(parts[1], 'base64url').toString('utf8')
    );
    return claims?.role === 'anon' ? key : null;
  } catch (_) {
    return null;
  }
}

function upstreamFailure(status, payload) {
  const remoteCode = safeRemoteCode(payload);
  const requestId = safeRequestId(payload?.request_id);
  if (status === 401 || status === 403) {
    return new ApiError({
      code: status === 401 ? 'authentication_failed' : 'forbidden',
      message:
        status === 401
          ? 'Sign in again to continue.'
          : 'You do not have permission to do that.',
      status,
      requestId,
    });
  }
  if (status === 404) {
    return new ApiError({
      code: 'not_found',
      message: 'The requested music item was not found.',
      status: 404,
      requestId,
    });
  }
  if (status === 409) {
    return new ApiError({
      code: remoteCode || 'conflict',
      message: 'The request conflicts with its current state.',
      status: 409,
      requestId,
    });
  }
  if (status === 429) {
    return new ApiError({
      code: 'rate_limited',
      message: 'Too many requests. Try again shortly.',
      status: 429,
      retryable: true,
      requestId,
    });
  }
  if (status >= 400 && status < 500) {
    return new ApiError({
      code: remoteCode || 'invalid_request',
      message: 'The request could not be completed.',
      status,
      requestId,
    });
  }
  return serviceUnavailable();
}

async function requestJson(url, { config, identity, method = 'GET', body }) {
  const anonymousBearer = identity ? null : legacyAnonBearer(config.key);
  let response;
  try {
    response = await fetch(url, {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(requestTimeoutMs()),
      headers: {
        Accept: 'application/json',
        apikey: config.key,
        ...(identity
          ? { Authorization: `Bearer ${identity.token}` }
          : anonymousBearer
          ? { Authorization: `Bearer ${anonymousBearer}` }
          : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (_) {
    throw serviceUnavailable();
  }

  const payload = await boundedJson(response);
  if (!response.ok) throw upstreamFailure(response.status, payload);
  return payload;
}

async function invokeFunction(name, body, { identity, catalog = false } = {}) {
  if (!FUNCTIONS.has(name)) throw serviceUnavailable();
  const config = catalog ? catalogSupabaseConfig() : limelightSupabaseConfig();
  return requestJson(`${config.url}/functions/v1/${name}`, {
    config,
    identity,
    method: 'POST',
    body,
  });
}

async function invokeRpc(name, body, { identity } = {}) {
  if (!RPCS.has(name) || !identity) throw serviceUnavailable();
  const config = limelightSupabaseConfig();
  return requestJson(`${config.url}/rest/v1/rpc/${name}`, {
    config,
    identity,
    method: 'POST',
    body,
  });
}

async function readResource(resource, params) {
  if (!RESOURCES.has(resource) || !(params instanceof URLSearchParams)) {
    throw serviceUnavailable();
  }
  const config = limelightSupabaseConfig();
  return requestJson(`${config.url}/rest/v1/${resource}?${params.toString()}`, {
    config,
  });
}

async function countResource(resource, params) {
  if (!RESOURCES.has(resource) || !(params instanceof URLSearchParams)) {
    throw serviceUnavailable();
  }
  const config = limelightSupabaseConfig();
  let response;
  try {
    response = await fetch(
      `${config.url}/rest/v1/${resource}?${params.toString()}`,
      {
        method: 'HEAD',
        redirect: 'error',
        signal: AbortSignal.timeout(requestTimeoutMs()),
        headers: {
          Accept: 'application/json',
          apikey: config.key,
          Prefer: 'count=exact',
          Range: '0-0',
        },
      }
    );
  } catch (_) {
    throw serviceUnavailable();
  }
  if (!response.ok) throw upstreamFailure(response.status, null);
  const contentRange = response.headers.get('content-range') || '';
  const match = contentRange.match(/\/(\d+)$/);
  const count = match ? Number(match[1]) : NaN;
  if (!Number.isSafeInteger(count) || count < 0) throw serviceUnavailable();
  return count;
}

module.exports = {
  countResource,
  invokeFunction,
  invokeRpc,
  readResource,
  requestJson,
  serviceUnavailable,
};
