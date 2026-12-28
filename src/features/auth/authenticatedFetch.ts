import { getFirebaseIdToken } from './firebase';

export class AuthenticatedApiError extends Error {
  status: number;
  code: string;
  retryable: boolean;
  requestId?: string;

  constructor(
    message: string,
    status: number,
    code = 'request_failed',
    retryable = false,
    requestId?: string
  ) {
    super(message);
    this.name = 'AuthenticatedApiError';
    this.status = status;
    this.code = code;
    this.retryable = retryable;
    this.requestId = requestId;
  }
}

type FailureEnvelope = {
  success?: false;
  error?: {
    code?: string;
    message?: string;
    retryable?: boolean;
    requestId?: string;
  };
};

export async function authenticatedJson<T>(
  path: string,
  body: Record<string, unknown>,
  idToken?: string,
  signal?: AbortSignal
): Promise<T> {
  if (!/^\/api\/v1\/[a-z0-9/_-]{1,160}$/.test(path)) {
    throw new AuthenticatedApiError(
      'The API destination is invalid.',
      0,
      'invalid_endpoint'
    );
  }
  const token = idToken || (await getFirebaseIdToken());
  let response: Response;
  try {
    response = await fetch(path, {
      method: 'POST',
      credentials: 'same-origin',
      signal,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new AuthenticatedApiError(
      'The server could not be reached.',
      0,
      'network_error',
      true
    );
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch (_) {
    throw new AuthenticatedApiError(
      'The server returned an invalid response.',
      response.status,
      'invalid_response'
    );
  }
  if (!response.ok) {
    const failure = payload as FailureEnvelope;
    throw new AuthenticatedApiError(
      failure.error?.message || 'The request could not be completed.',
      response.status,
      failure.error?.code,
      failure.error?.retryable,
      failure.error?.requestId
    );
  }
  const envelope = payload as { success?: boolean; data?: T };
  if (envelope.success !== true || envelope.data === undefined) {
    throw new AuthenticatedApiError(
      'The server returned an invalid response.',
      response.status,
      'invalid_response'
    );
  }
  return envelope.data;
}
