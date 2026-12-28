import { authenticatedJson } from '../auth/authenticatedFetch';

const ENDPOINT = '/api/v1/direct-media';

type RequestOptions = { idToken?: string; signal?: AbortSignal };

export interface DirectMediaCapabilities {
  requestId: string;
  enabled: boolean;
  expiresAt: string;
  pipelineRevision: string;
  features: string[];
  limits: {
    audioBytes: number;
    videoBytes: number;
    durationSeconds: number;
  };
  containers: { audio: string[]; video: string[] };
}

export interface UploadTicket {
  requestId: string;
  operationId: string;
  uploadId: string;
  kind: 'audio' | 'video';
  sourceSha256: string;
  sizeBytes: number;
  ingressBucket: 'direct-media-ingress-v1';
  storagePath: string;
  uploadToken: string;
  uploadUrl: string;
  expiresAt: string;
}

function request<T>(body: Record<string, unknown>, options: RequestOptions) {
  return authenticatedJson<T>(ENDPOINT, body, options.idToken, options.signal);
}

export const directMediaApi = {
  capabilities: (options: RequestOptions = {}) =>
    request<DirectMediaCapabilities>({ action: 'capabilities' }, options),

  create: (
    input: {
      operationId: string;
      kind: 'audio' | 'video';
      fileName: string;
      sizeBytes: number;
      sourceSha256: string;
    },
    options: RequestOptions = {}
  ) => request<UploadTicket>({ action: 'create', ...input }, options),

  commit: (
    input: {
      operationId: string;
      uploadId: string;
      sourceSha256: string;
      sizeBytes: number;
    },
    options: RequestOptions = {}
  ) =>
    request<{ requestId: string; jobId: string; state: string }>(
      { action: 'commit', ...input },
      options
    ),

  status: (
    input: {
      operationId: string;
      uploadId: string;
      jobId: string;
      kind: 'audio' | 'video';
      sourceSha256: string;
    },
    options: RequestOptions = {}
  ) =>
    request<{
      requestId: string;
      jobId: string;
      state: 'queued' | 'processing' | 'ready' | 'rejected' | 'failed';
      asset?: {
        assetId: string;
        kind: 'audio' | 'video';
        playbackUrl: string;
        manifestUrl: string;
        durationSeconds: number;
        processorRevision: string;
        processedAt: string;
      };
    }>({ action: 'status', ...input }, options),

  finalize: (
    input: {
      assetId: string;
      operationId: string;
      title: string;
      artistName: string;
      albumName?: string;
      genre?: string;
      explicit: boolean;
      caption?: string;
      coverAssetId?: string;
    },
    options: RequestOptions = {}
  ) =>
    request<{
      requestId: string;
      trackId: string;
      share: {
        id: string;
        uid: string;
        trackId: string;
        caption: string | null;
        shareCount: number;
      };
    }>({ action: 'finalize', ...input }, options),

  discard: (
    input:
      | { operationId: string; uploadId: string }
      | { operationId: string; assetId: string },
    options: RequestOptions = {}
  ) =>
    request<{ requestId: string; discarded: true }>(
      { action: 'discard', ...input },
      options
    ),
};

export async function uploadDirectMediaFile(
  ticket: UploadTicket,
  file: File,
  options: { signal?: AbortSignal; cacheControl?: 'no-store' } = {}
) {
  const extensionAllowed =
    ticket.kind === 'audio'
      ? /\.(mp3|m4a|wav)$/i.test(file.name)
      : /\.(mp4|mov)$/i.test(file.name);
  let uploadUrl: URL;
  try {
    uploadUrl = new URL(ticket.uploadUrl);
  } catch (_) {
    throw new Error('The upload ticket is invalid.');
  }
  if (
    uploadUrl.protocol !== 'https:' ||
    uploadUrl.username ||
    uploadUrl.password ||
    uploadUrl.port ||
    !/^[a-z0-9-]+\.supabase\.co$/i.test(uploadUrl.hostname) ||
    uploadUrl.pathname !==
      `/storage/v1/object/upload/sign/direct-media-ingress-v1/${ticket.storagePath
        .split('/')
        .map(encodeURIComponent)
        .join('/')}` ||
    uploadUrl.searchParams.size !== 1 ||
    uploadUrl.searchParams.get('token') !== ticket.uploadToken ||
    ticket.ingressBucket !== 'direct-media-ingress-v1' ||
    !ticket.uploadToken ||
    !Number.isFinite(Date.parse(ticket.expiresAt)) ||
    Date.parse(ticket.expiresAt) <= Date.now() ||
    file.size !== ticket.sizeBytes ||
    !extensionAllowed
  ) {
    throw new Error('The upload ticket is invalid.');
  }
  const body = new FormData();
  body.append('cacheControl', 'no-store');
  body.append('', file);
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    signal: options.signal,
    headers: { 'x-upsert': 'false' },
    body,
  });
  if (!response.ok) {
    throw new Error(
      response.status === 409
        ? 'This upload ticket has already been used.'
        : 'The file could not be uploaded.'
    );
  }
}
