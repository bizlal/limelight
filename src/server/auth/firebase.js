const {
  applicationDefault,
  cert,
  getApp,
  getApps,
  initializeApp,
} = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { ApiError } = require('../http/errors');

const APP_NAME = 'limelight-next-server';
const MAX_TOKEN_LENGTH = 8192;

function configuredCredential() {
  const encoded = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (encoded) {
    let serviceAccount;
    try {
      serviceAccount = JSON.parse(encoded);
    } catch (_) {
      throw notConfigured();
    }
    if (
      !serviceAccount ||
      typeof serviceAccount !== 'object' ||
      typeof serviceAccount.project_id !== 'string' ||
      typeof serviceAccount.client_email !== 'string' ||
      typeof serviceAccount.private_key !== 'string'
    ) {
      throw notConfigured();
    }
    return {
      credential: cert(serviceAccount),
      projectId: serviceAccount.project_id,
    };
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (projectId && clientEmail && privateKey) {
    return {
      credential: cert({
        projectId,
        clientEmail,
        privateKey: privateKey.replace(/\\n/g, '\n'),
      }),
      projectId,
    };
  }

  if (
    projectId &&
    process.env.FIREBASE_USE_APPLICATION_DEFAULT_CREDENTIALS === 'true'
  ) {
    return { credential: applicationDefault(), projectId };
  }

  throw notConfigured();
}

function notConfigured() {
  return new ApiError({
    code: 'not_configured',
    message: 'Sign-in verification is not configured.',
    status: 503,
    retryable: true,
  });
}

function firebaseApp() {
  if (getApps().some((app) => app.name === APP_NAME)) {
    return getApp(APP_NAME);
  }
  const { credential, projectId } = configuredCredential();
  return initializeApp({ credential, projectId }, APP_NAME);
}

function bearerToken(req) {
  const value = req.headers?.authorization;
  if (typeof value !== 'string') {
    throw new ApiError({
      code: 'authentication_required',
      message: 'Sign in to continue.',
      status: 401,
    });
  }
  const match = value.match(/^Bearer\s+([^\s]+)$/i);
  if (!match || match[1].length > MAX_TOKEN_LENGTH) {
    throw new ApiError({
      code: 'invalid_token',
      message: 'Sign in again to continue.',
      status: 401,
    });
  }
  return match[1];
}

function validUid(value) {
  if (typeof value !== 'string' || value.length < 1 || value.length > 128) {
    return false;
  }
  return ![...value].some((character) => {
    const codePoint = character.codePointAt(0);
    return codePoint === 0 || (codePoint >= 0xd800 && codePoint <= 0xdfff);
  });
}

async function authenticateRequest(req) {
  const token = bearerToken(req);
  let decoded;
  try {
    decoded = await getAuth(firebaseApp()).verifyIdToken(token, true);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const code = error?.code;
    if (
      code === 'auth/invalid-credential' ||
      code === 'app/invalid-credential' ||
      code === 'app/invalid-app-options'
    ) {
      throw notConfigured();
    }
    throw new ApiError({
      code:
        code === 'auth/id-token-expired' ? 'token_expired' : 'invalid_token',
      message: 'Sign in again to continue.',
      status: 401,
    });
  }

  if (!validUid(decoded.uid) || decoded.sub !== decoded.uid) {
    throw new ApiError({
      code: 'invalid_token',
      message: 'Sign in again to continue.',
      status: 401,
    });
  }
  return { uid: decoded.uid, token };
}

module.exports = {
  authenticateRequest,
  bearerToken,
  firebaseApp,
  validUid,
};
