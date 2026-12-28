const { createHash } = require('node:crypto');
const { ApiError } = require('../http/errors');
const {
  boundedText,
  identifier,
  optionalCaption,
  positiveInteger,
  uuid,
} = require('../http/validation');
const { limelightSupabaseConfig } = require('../supabase/config');
const { invokeFunction } = require('../supabase/http');

const CONTRACT_VERSION = 1;
const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
const MAX_VIDEO_BYTES = 200 * 1024 * 1024;
const REQUIRED_FEATURES = [
  'private_ingress',
  'server_decode',
  'normalized_output',
  'owner_bound_finalize',
  'idempotent_finalize',
  'status',
  'discard',
  'adaptive_hls',
  'progressive_fallback',
  'self_hosted_analysis',
  'private_archive',
];
const ACTIONS = new Set([
  'capabilities',
  'create',
  'commit',
  'status',
  'finalize',
  'discard',
]);

function contractFailure() {
  return new ApiError({
    code: 'invalid_contract',
    message: 'The upload service returned an invalid response.',
    status: 503,
    retryable: true,
  });
}

function contractUuid(value) {
  if (
    typeof value !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value
    )
  ) {
    throw contractFailure();
  }
  return value.toLowerCase();
}

function contractIdentifier(value) {
  if (
    typeof value !== 'string' ||
    !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value)
  ) {
    throw contractFailure();
  }
  return value;
}

function contractPositiveInteger(value, maximum) {
  if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
    throw contractFailure();
  }
  return value;
}

function contractExactKeys(value, keys) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== keys.length ||
    !keys.every((key) => Object.hasOwn(value, key))
  ) {
    throw contractFailure();
  }
  return value;
}

function contractExactStringSet(value, expected) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw contractFailure();
  }
  const unique = new Set(value);
  if (
    unique.size !== expected.length ||
    expected.some((item) => !unique.has(item))
  ) {
    throw contractFailure();
  }
  return [...expected];
}

function contractPastInstant(value) {
  if (typeof value !== 'string') throw contractFailure();
  const date = new Date(value);
  if (
    !Number.isFinite(date.getTime()) ||
    date.getTime() > Date.now() + 60_000
  ) {
    throw contractFailure();
  }
  return date.toISOString();
}

function sha256(value) {
  if (typeof value !== 'string' || !/^[a-f0-9]{64}$/.test(value)) {
    throw new ApiError({
      code: 'invalid_request',
      message: 'A valid source checksum is required.',
      status: 400,
    });
  }
  return value;
}

function fileName(value, kind) {
  const allowed = kind === 'audio' ? ['mp3', 'm4a', 'wav'] : ['mp4', 'mov'];
  if (
    typeof value !== 'string' ||
    value.length < 3 ||
    value.length > 255 ||
    value === '.' ||
    value === '..' ||
    /[/\\?#]/.test(value) ||
    [...value].some((character) => {
      const codePoint = character.codePointAt(0);
      return codePoint < 0x20 || codePoint === 0x7f;
    })
  ) {
    throw invalidUpload();
  }
  const extension = value.match(/\.([A-Za-z0-9]+)$/)?.[1]?.toLowerCase();
  if (!extension || !allowed.includes(extension)) throw invalidUpload();
  return value;
}

function invalidUpload() {
  return new ApiError({
    code: 'invalid_request',
    message: 'The upload request is invalid.',
    status: 400,
  });
}

function optionalText(value, field, maximum) {
  if (value === undefined || value === null || value === '') return null;
  return boundedText(value, { field, maximum });
}

function exactInput(body, required, optional = []) {
  const accepted = new Set(['action', ...required, ...optional]);
  if (
    !required.every((key) => Object.hasOwn(body, key)) ||
    Object.keys(body).some((key) => !accepted.has(key))
  ) {
    throw invalidUpload();
  }
}

function normalizeRequest(body) {
  const action = body.action;
  if (typeof action !== 'string' || !ACTIONS.has(action)) throw invalidUpload();
  if (action === 'capabilities') {
    exactInput(body, []);
    return { action, request: { contract_version: CONTRACT_VERSION, action } };
  }
  if (action === 'create') {
    exactInput(body, [
      'operationId',
      'kind',
      'fileName',
      'sizeBytes',
      'sourceSha256',
    ]);
    if (body.kind !== 'audio' && body.kind !== 'video') throw invalidUpload();
    const maximum = body.kind === 'audio' ? MAX_AUDIO_BYTES : MAX_VIDEO_BYTES;
    return {
      action,
      context: {
        operationId: identifier(body.operationId, 'operation id'),
        kind: body.kind,
        sourceSha256: sha256(body.sourceSha256),
        sizeBytes: positiveInteger(body.sizeBytes, 'file size', maximum),
      },
      request: {
        contract_version: CONTRACT_VERSION,
        action,
        operation_id: identifier(body.operationId, 'operation id'),
        kind: body.kind,
        file_name: fileName(body.fileName, body.kind),
        size_bytes: positiveInteger(body.sizeBytes, 'file size', maximum),
        source_sha256: sha256(body.sourceSha256),
      },
    };
  }
  if (action === 'commit') {
    exactInput(body, ['operationId', 'uploadId', 'sourceSha256', 'sizeBytes']);
    return {
      action,
      context: {
        operationId: identifier(body.operationId, 'operation id'),
        uploadId: uuid(body.uploadId, 'upload id'),
      },
      request: {
        contract_version: CONTRACT_VERSION,
        action,
        operation_id: identifier(body.operationId, 'operation id'),
        upload_id: uuid(body.uploadId, 'upload id'),
        source_sha256: sha256(body.sourceSha256),
        size_bytes: positiveInteger(
          body.sizeBytes,
          'file size',
          MAX_VIDEO_BYTES
        ),
      },
    };
  }
  if (action === 'status') {
    exactInput(body, [
      'operationId',
      'uploadId',
      'jobId',
      'kind',
      'sourceSha256',
    ]);
    if (body.kind !== 'audio' && body.kind !== 'video') throw invalidUpload();
    return {
      action,
      context: {
        operationId: identifier(body.operationId, 'operation id'),
        uploadId: uuid(body.uploadId, 'upload id'),
        jobId: uuid(body.jobId, 'job id'),
        kind: body.kind,
        sourceSha256: sha256(body.sourceSha256),
      },
      request: {
        contract_version: CONTRACT_VERSION,
        action,
        operation_id: identifier(body.operationId, 'operation id'),
        upload_id: uuid(body.uploadId, 'upload id'),
        job_id: uuid(body.jobId, 'job id'),
      },
    };
  }
  if (action === 'finalize') {
    exactInput(
      body,
      ['assetId', 'operationId', 'title', 'artistName', 'explicit'],
      ['albumName', 'genre', 'caption', 'coverAssetId']
    );
    if (typeof body.explicit !== 'boolean') throw invalidUpload();
    const request = {
      contract_version: CONTRACT_VERSION,
      action,
      asset_id: uuid(body.assetId, 'asset id'),
      operation_id: identifier(body.operationId, 'operation id'),
      title: boundedText(body.title, { field: 'title', maximum: 100 }),
      artist_name: boundedText(body.artistName, {
        field: 'artist name',
        maximum: 100,
      }),
      explicit: body.explicit,
    };
    const albumName = optionalText(body.albumName, 'album name', 100);
    const genre = optionalText(body.genre, 'genre', 100);
    const caption = optionalCaption(body.caption);
    if (albumName !== null) request.album_name = albumName;
    if (genre !== null) request.genre = genre;
    if (caption !== null) request.caption = caption;
    if (body.coverAssetId !== undefined && body.coverAssetId !== null) {
      request.cover_asset_id = uuid(body.coverAssetId, 'cover asset id');
    }
    return {
      action,
      context: {
        assetId: request.asset_id,
        operationId: request.operation_id,
      },
      request,
    };
  }
  exactInput(body, ['operationId'], ['uploadId', 'assetId']);
  if ((body.uploadId === undefined) === (body.assetId === undefined)) {
    throw invalidUpload();
  }
  const request = {
    contract_version: CONTRACT_VERSION,
    action,
    operation_id: identifier(body.operationId, 'operation id'),
  };
  if (body.uploadId !== undefined) {
    request.upload_id = uuid(body.uploadId, 'upload id');
  } else {
    request.asset_id = uuid(body.assetId, 'asset id');
  }
  return { action, context: request, request };
}

function envelopeData(value) {
  contractExactKeys(value, ['contract_version', 'request_id', 'data']);
  if (
    value.contract_version !== CONTRACT_VERSION ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value.request_id
    ) ||
    !value.data ||
    typeof value.data !== 'object' ||
    Array.isArray(value.data)
  ) {
    throw contractFailure();
  }
  return { data: value.data, requestId: value.request_id };
}

function futureInstant(value, maximumTtlMs = 10 * 60_000) {
  if (typeof value !== 'string') throw contractFailure();
  const date = new Date(value);
  const now = Date.now();
  if (
    !Number.isFinite(date.getTime()) ||
    date.getTime() <= now ||
    date.getTime() > now + maximumTtlMs
  ) {
    throw contractFailure();
  }
  return date.toISOString();
}

function sanitizePath(value, uploadId) {
  if (
    typeof value !== 'string' ||
    value.length > 1024 ||
    value.startsWith('/') ||
    value.includes('\\') ||
    value.includes('%') ||
    value.includes('?') ||
    value.includes('#')
  ) {
    throw contractFailure();
  }
  const parts = value.split('/');
  if (
    parts.length < 3 ||
    parts.some((part) => !part || part === '.' || part === '..') ||
    parts[1] !== uploadId
  ) {
    throw contractFailure();
  }
  return value;
}

function ownerSegment(uid) {
  return `h.${createHash('sha256').update(uid, 'utf8').digest('hex')}`;
}

function sanitizeCapabilities(data) {
  contractExactKeys(data, [
    'enabled',
    'expires_at',
    'pipeline_revision',
    'features',
    'limits',
    'containers',
  ]);
  contractExactKeys(data.limits, [
    'audio_bytes',
    'video_bytes',
    'duration_seconds',
  ]);
  contractExactKeys(data.containers, ['audio', 'video']);
  const features = contractExactStringSet(data.features, REQUIRED_FEATURES);
  const audioContainers = contractExactStringSet(data.containers.audio, [
    'mp3',
    'm4a',
    'wav',
  ]);
  const videoContainers = contractExactStringSet(data.containers.video, [
    'mp4',
    'mov',
  ]);
  if (
    typeof data.enabled !== 'boolean' ||
    typeof data.pipeline_revision !== 'string' ||
    data.limits?.audio_bytes !== MAX_AUDIO_BYTES ||
    data.limits?.video_bytes !== MAX_VIDEO_BYTES ||
    data.limits?.duration_seconds !== 600
  ) {
    throw contractFailure();
  }
  return {
    enabled: data.enabled,
    expiresAt: futureInstant(data.expires_at),
    pipelineRevision: contractIdentifier(data.pipeline_revision),
    features,
    limits: {
      audioBytes: MAX_AUDIO_BYTES,
      videoBytes: MAX_VIDEO_BYTES,
      durationSeconds: 600,
    },
    containers: { audio: audioContainers, video: videoContainers },
  };
}

function sanitizeCreate(data, identity, context) {
  contractExactKeys(data, [
    'upload_id',
    'owner_uid',
    'ingress_bucket',
    'storage_path',
    'upload_token',
    'expires_at',
  ]);
  if (
    data.owner_uid !== identity.uid ||
    data.ingress_bucket !== 'direct-media-ingress-v1' ||
    typeof data.upload_token !== 'string' ||
    !data.upload_token ||
    data.upload_token.length > 4096 ||
    /\s|:\/\//.test(data.upload_token)
  ) {
    throw contractFailure();
  }
  const uploadId = contractUuid(data.upload_id);
  const storagePath = sanitizePath(data.storage_path, uploadId);
  const expectedOwner = ownerSegment(identity.uid);
  const storageParts = storagePath.split('/');
  const sourcePattern =
    context.kind === 'audio'
      ? /^source\.(mp3|m4a|wav)$/i
      : /^source\.(mp4|mov)$/i;
  if (
    storageParts.length !== 3 ||
    storageParts[0] !== expectedOwner ||
    !sourcePattern.test(storageParts[2])
  ) {
    throw contractFailure();
  }
  const encodedPath = storagePath
    .split('/')
    .map((part) =>
      encodeURIComponent(part).replace(
        /[!'()*]/g,
        (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`
      )
    )
    .join('/');
  const uploadUrl =
    `${limelightSupabaseConfig().url}/storage/v1/object/upload/sign/` +
    `direct-media-ingress-v1/${encodedPath}?token=${encodeURIComponent(
      data.upload_token
    )}`;
  return {
    operationId: context.operationId,
    uploadId,
    kind: context.kind,
    sourceSha256: context.sourceSha256,
    sizeBytes: context.sizeBytes,
    ingressBucket: 'direct-media-ingress-v1',
    storagePath,
    uploadToken: data.upload_token,
    uploadUrl,
    expiresAt: futureInstant(data.expires_at),
  };
}

function sanitizeCommit(data) {
  contractExactKeys(data, ['job_id', 'state']);
  const state = data.state;
  if (!['queued', 'processing', 'ready'].includes(state))
    throw contractFailure();
  return { jobId: contractUuid(data.job_id), state };
}

function contractAssetUrl(value, { base, bucket, storagePath }) {
  if (typeof value !== 'string' || value.length > 2048) {
    throw contractFailure();
  }
  let url;
  try {
    url = new URL(value);
  } catch (_) {
    throw contractFailure();
  }
  const configured = new URL(base);
  const expectedPath = `/storage/v1/object/public/${bucket}/${storagePath}`;
  const expectedUrl = `${configured.origin}${expectedPath}`;
  if (
    value !== expectedUrl ||
    url.protocol !== configured.protocol ||
    url.hostname !== configured.hostname ||
    url.port !== configured.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== expectedPath
  ) {
    throw contractFailure();
  }
  return url.toString();
}

function sanitizeStatus(data, identity, context) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw contractFailure();
  }
  const jobId = contractUuid(data.job_id);
  if (jobId !== context.jobId) throw contractFailure();
  if (data.state !== 'ready') {
    contractExactKeys(data, ['job_id', 'state']);
    if (!['queued', 'processing', 'rejected', 'failed'].includes(data.state)) {
      throw contractFailure();
    }
    return { jobId, state: data.state };
  }
  contractExactKeys(data, ['job_id', 'state', 'asset']);
  const asset = data.asset;
  contractExactKeys(asset, [
    'asset_id',
    'owner_uid',
    'upload_id',
    'kind',
    'state',
    'source_sha256',
    'output_sha256',
    'normalized_content_type',
    'playback_storage_path',
    'playback_url',
    'adaptive',
    'duration_seconds',
    'processor_revision',
    'processed_at',
  ]);
  if (
    !asset ||
    typeof asset !== 'object' ||
    asset.owner_uid !== identity.uid ||
    asset.upload_id !== context.uploadId ||
    asset.state !== 'ready' ||
    asset.kind !== context.kind ||
    asset.source_sha256 !== context.sourceSha256 ||
    !/^[a-f0-9]{64}$/.test(asset.output_sha256)
  ) {
    throw contractFailure();
  }
  const assetId = contractUuid(asset.asset_id);
  const base = limelightSupabaseConfig().url;
  const owner = ownerSegment(identity.uid);
  const playbackStoragePath =
    asset.kind === 'audio'
      ? `${owner}/${context.uploadId}/normalized.m4a`
      : `${owner}/${context.uploadId}/normalized.mp4`;
  if (
    asset.playback_storage_path !== playbackStoragePath ||
    asset.normalized_content_type !==
      (asset.kind === 'audio' ? 'audio/mp4' : 'video/mp4')
  ) {
    throw contractFailure();
  }
  const playbackUrl = contractAssetUrl(asset.playback_url, {
    base,
    bucket: asset.kind === 'audio' ? 'share-audio' : 'share-video',
    storagePath: playbackStoragePath,
  });
  contractExactKeys(asset.adaptive, [
    'protocol',
    'manifest_storage_path',
    'manifest_url',
    'manifest_content_type',
    'variant_count',
  ]);
  const manifestStoragePath = `${owner}/${context.uploadId}/hls/master.m3u8`;
  if (asset.adaptive.manifest_storage_path !== manifestStoragePath) {
    throw contractFailure();
  }
  const manifestUrl = contractAssetUrl(asset.adaptive?.manifest_url, {
    base,
    bucket: 'share-streaming-v1',
    storagePath: manifestStoragePath,
  });
  if (
    asset.adaptive?.protocol !== 'hls' ||
    asset.adaptive?.manifest_content_type !== 'application/vnd.apple.mpegurl' ||
    !Number.isSafeInteger(asset.adaptive?.variant_count) ||
    asset.adaptive.variant_count < 1 ||
    asset.adaptive.variant_count > 8
  ) {
    throw contractFailure();
  }
  return {
    jobId,
    state: 'ready',
    asset: {
      assetId,
      kind: asset.kind,
      playbackUrl,
      manifestUrl,
      durationSeconds: contractPositiveInteger(asset.duration_seconds, 600),
      processorRevision: contractIdentifier(asset.processor_revision),
      processedAt: contractPastInstant(asset.processed_at),
    },
  };
}

function sanitizeFinalize(data, identity) {
  contractExactKeys(data, ['track_id', 'share']);
  const trackId = contractUuid(data.track_id);
  const share = data.share;
  contractExactKeys(share, [
    'id',
    'uid',
    'track_id',
    'caption',
    'share_count',
    'first_shared_at',
    'last_shared_at',
  ]);
  if (
    !share ||
    typeof share !== 'object' ||
    share.uid !== identity.uid ||
    share.track_id !== trackId
  ) {
    throw contractFailure();
  }
  const caption = share.caption;
  if (
    caption !== null &&
    (typeof caption !== 'string' || caption.length > 280)
  ) {
    throw contractFailure();
  }
  const firstSharedAt = contractPastInstant(share.first_shared_at);
  const lastSharedAt = contractPastInstant(share.last_shared_at);
  if (Date.parse(firstSharedAt) > Date.parse(lastSharedAt)) {
    throw contractFailure();
  }
  return {
    trackId,
    share: {
      id: contractUuid(share.id),
      uid: identity.uid,
      trackId,
      caption,
      shareCount: contractPositiveInteger(share.share_count, 2_147_483_647),
      firstSharedAt,
      lastSharedAt,
    },
  };
}

function sanitizeResponse(action, data, identity, context) {
  if (action === 'capabilities') return sanitizeCapabilities(data);
  if (action === 'create') return sanitizeCreate(data, identity, context);
  if (action === 'commit') return sanitizeCommit(data);
  if (action === 'status') return sanitizeStatus(data, identity, context);
  if (action === 'finalize') return sanitizeFinalize(data, identity);
  if (data.discarded !== true || Object.keys(data).length !== 1) {
    throw contractFailure();
  }
  return { discarded: true };
}

async function directMediaAction({ identity, body }) {
  const normalized = normalizeRequest(body);
  const envelope = await invokeFunction('direct-media-v1', normalized.request, {
    identity,
  });
  const { data, requestId } = envelopeData(envelope);
  return {
    requestId,
    ...sanitizeResponse(
      normalized.action,
      data,
      identity,
      normalized.context || {}
    ),
  };
}

module.exports = {
  ACTIONS,
  CONTRACT_VERSION,
  REQUIRED_FEATURES,
  directMediaAction,
  normalizeRequest,
  ownerSegment,
};
