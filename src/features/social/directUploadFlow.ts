import { directMediaApi, uploadDirectMediaFile } from '../direct-media/api';

export const DIRECT_AUDIO_LIMIT = 50 * 1024 * 1024;
export const DIRECT_AUDIO_EXTENSIONS = ['mp3', 'm4a', 'wav'] as const;

export interface DirectMediaMetadata {
  title: string;
  artistName: string;
  albumName?: string;
  genre?: string;
  caption?: string;
  explicit: boolean;
}

export type DirectMediaStage =
  | 'checking'
  | 'hashing'
  | 'authorizing'
  | 'uploading'
  | 'processing'
  | 'publishing';

// The legacy ESLint parser treats this type-only tuple name as a runtime var.
// eslint-disable-next-line no-unused-vars
type StageReporter = (...args: [DirectMediaStage]) => void;

function operationId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const values = crypto.getRandomValues(new Uint8Array(16));
  values[6] = (values[6] & 0x0f) | 0x40;
  values[8] = (values[8] & 0x3f) | 0x80;
  const hex = Array.from(values, (value) =>
    value.toString(16).padStart(2, '0')
  ).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(
    12,
    16
  )}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function sha256(file: File) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    await file.arrayBuffer()
  );
  return Array.from(new Uint8Array(digest), (value) =>
    value.toString(16).padStart(2, '0')
  ).join('');
}

function validateFile(file: File) {
  const extension = file.name.match(/\.([^.]+)$/)?.[1]?.toLowerCase();
  if (
    !extension ||
    !DIRECT_AUDIO_EXTENSIONS.includes(
      extension as (typeof DIRECT_AUDIO_EXTENSIONS)[number]
    )
  ) {
    throw new Error('Choose an MP3, M4A, or WAV audio file.');
  }
  if (file.size <= 0 || file.size > DIRECT_AUDIO_LIMIT)
    throw new Error(
      'Audio must be larger than 0 bytes and no more than 50 MB.'
    );
  if (
    file.name.length > 255 ||
    ['/', '\\', '?', '#'].some((character) => file.name.includes(character)) ||
    Array.from(file.name).some((character) => {
      const code = character.charCodeAt(0);
      return code < 32 || code === 127;
    })
  )
    throw new Error('Choose a file with a standard file name.');
}

function delay(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer);
        reject(new DOMException('Upload cancelled.', 'AbortError'));
      },
      { once: true }
    );
  });
}

export async function publishDirectAudio({
  file,
  metadata,
  signal,
  onStage,
}: {
  file: File;
  metadata: DirectMediaMetadata;
  signal: AbortSignal;
  onStage: StageReporter;
}) {
  validateFile(file);
  onStage('checking');
  const capabilities = await directMediaApi.capabilities({ signal });
  const extension = file.name.split('.').pop()?.toLowerCase() || '';
  if (
    !capabilities.enabled ||
    capabilities.limits.audioBytes < file.size ||
    !capabilities.containers.audio.includes(extension)
  ) {
    throw new Error('Secure direct audio upload is not enabled for this file.');
  }

  onStage('hashing');
  const checksum = await sha256(file);
  if (signal.aborted) throw new DOMException('Upload cancelled.', 'AbortError');
  const id = operationId();

  onStage('authorizing');
  const ticket = await directMediaApi.create(
    {
      operationId: id,
      kind: 'audio',
      fileName: file.name,
      sizeBytes: file.size,
      sourceSha256: checksum,
    },
    { signal }
  );
  let finalized = false;
  try {
    onStage('uploading');
    await uploadDirectMediaFile(ticket, file, {
      signal,
      cacheControl: 'no-store',
    });

    onStage('processing');
    const commit = await directMediaApi.commit(
      {
        operationId: id,
        uploadId: ticket.uploadId,
        sourceSha256: checksum,
        sizeBytes: file.size,
      },
      { signal }
    );
    let status = await directMediaApi.status(
      {
        operationId: id,
        uploadId: ticket.uploadId,
        jobId: commit.jobId,
        kind: 'audio',
        sourceSha256: checksum,
      },
      { signal }
    );
    for (
      let attempt = 0;
      status.state !== 'ready' && attempt < 120;
      attempt += 1
    ) {
      if (status.state === 'failed' || status.state === 'rejected')
        throw new Error('The media processor could not accept this file.');
      await delay(3_000, signal);
      status = await directMediaApi.status(
        {
          operationId: id,
          uploadId: ticket.uploadId,
          jobId: commit.jobId,
          kind: 'audio',
          sourceSha256: checksum,
        },
        { signal }
      );
    }
    if (status.state !== 'ready' || !status.asset?.assetId)
      throw new Error('Media processing is still pending. Try again later.');

    onStage('publishing');
    const result = await directMediaApi.finalize(
      {
        assetId: status.asset.assetId,
        operationId: id,
        title: metadata.title.trim(),
        artistName: metadata.artistName.trim(),
        ...(metadata.albumName?.trim()
          ? { albumName: metadata.albumName.trim() }
          : {}),
        ...(metadata.genre?.trim() ? { genre: metadata.genre.trim() } : {}),
        ...(metadata.caption?.trim()
          ? { caption: metadata.caption.trim() }
          : {}),
        explicit: metadata.explicit,
      },
      { signal }
    );
    finalized = true;
    return result;
  } finally {
    if (!finalized) {
      directMediaApi
        .discard({ operationId: id, uploadId: ticket.uploadId })
        .catch(() => undefined);
    }
  }
}
