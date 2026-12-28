const { ApiError } = require('../http/errors');

function notConfigured(service) {
  return new ApiError({
    code: 'not_configured',
    message: `${service} is not configured.`,
    status: 503,
    retryable: true,
  });
}

function decodeJwtPayload(value) {
  const parts = value.split('.');
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch (_) {
    return null;
  }
}

function validatePublishableKey(value, service) {
  if (
    typeof value !== 'string' ||
    value.length < 20 ||
    value.length > 4096 ||
    /\s/.test(value) ||
    value.startsWith('sb_secret_')
  ) {
    throw notConfigured(service);
  }
  const claims = decodeJwtPayload(value);
  if (claims?.role === 'service_role') throw notConfigured(service);
  return value;
}

function validateBaseUrl(raw, service) {
  let url;
  try {
    url = new URL(raw);
  } catch (_) {
    throw notConfigured(service);
  }

  const localDevelopment =
    process.env.NODE_ENV !== 'production' &&
    ['127.0.0.1', 'localhost'].includes(url.hostname) &&
    url.protocol === 'http:';
  const hosted =
    url.protocol === 'https:' &&
    (url.port === '' || url.port === '443') &&
    /^[a-z0-9-]+\.supabase\.co$/i.test(url.hostname);
  if (
    (!hosted && !localDevelopment) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.pathname !== '' && url.pathname !== '/')
  ) {
    throw notConfigured(service);
  }
  return url.origin;
}

function limelightSupabaseConfig() {
  const service = 'Limelight data';
  const url =
    process.env.LIMELIGHT_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const key =
    process.env.LIMELIGHT_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    '';
  return {
    url: validateBaseUrl(url, service),
    key: validatePublishableKey(key, service),
  };
}

function catalogSupabaseConfig() {
  const service = 'Apple Music catalog';
  let rawUrl = process.env.APPLE_MUSIC_CATALOG_SUPABASE_URL || '';
  const functionsUrl = process.env.APPLE_MUSIC_CATALOG_FUNCTIONS_URL;
  if (!rawUrl && functionsUrl) {
    try {
      const parsed = new URL(functionsUrl);
      if (parsed.pathname.replace(/\/+$/, '') !== '/functions/v1') {
        throw new Error('invalid path');
      }
      parsed.pathname = '/';
      rawUrl = parsed.toString();
    } catch (_) {
      throw notConfigured(service);
    }
  }
  return {
    url: validateBaseUrl(rawUrl, service),
    key: validatePublishableKey(
      process.env.APPLE_MUSIC_CATALOG_PUBLISHABLE_KEY || '',
      service
    ),
  };
}

module.exports = {
  catalogSupabaseConfig,
  limelightSupabaseConfig,
  validateBaseUrl,
  validatePublishableKey,
};
