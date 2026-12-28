import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  FiCheckCircle,
  FiFile,
  FiLock,
  FiMapPin,
  FiMusic,
  FiUploadCloud,
  FiX,
} from 'react-icons/fi';
import { authenticatedJson } from '../auth/authenticatedFetch';
import { API_ENDPOINTS } from '../catalog/endpoints';
import {
  DIRECT_AUDIO_EXTENSIONS,
  DIRECT_AUDIO_LIMIT,
  publishDirectAudio,
  type DirectMediaStage,
} from './directUploadFlow';

const genres = [
  'Afrobeat',
  'Alternative',
  'Country',
  'Electronic',
  'Hip-Hop',
  'House',
  'Indie',
  'Jazz',
  'Latin',
  'Pop',
  'R&B',
  'Reggae',
  'Rock',
];
const stageLabels: Record<DirectMediaStage, string> = {
  checking: 'Checking secure upload capability…',
  hashing: 'Creating a private file fingerprint…',
  authorizing: 'Authorizing private ingress…',
  uploading: 'Uploading to private ingress…',
  processing: 'Normalizing audio for playback…',
  publishing: 'Publishing the verified track…',
};

type FormState =
  | 'idle'
  | DirectMediaStage
  | 'nearby'
  | 'done'
  | 'error'
  | 'cancelled';

export function UploadTrackPage() {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [artistName, setArtistName] = useState('');
  const [albumName, setAlbumName] = useState('');
  const [genre, setGenre] = useState('');
  const [caption, setCaption] = useState('');
  const [explicit, setExplicit] = useState(false);
  const [nearby, setNearby] = useState(false);
  const [state, setState] = useState<FormState>('idle');
  const [message, setMessage] = useState(
    'Your file stays private while Limelight checks and normalizes it for playback.'
  );
  const [publishedTrack, setPublishedTrack] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const coverPreview = useMemo(
    () => (coverFile ? URL.createObjectURL(coverFile) : null),
    [coverFile]
  );

  useEffect(
    () => () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    },
    [coverPreview]
  );

  const chooseAudio = (candidate: File | null) => {
    if (!candidate) return;
    const extension = candidate.name.match(/\.([^.]+)$/)?.[1]?.toLowerCase();
    if (
      !extension ||
      !DIRECT_AUDIO_EXTENSIONS.includes(
        extension as (typeof DIRECT_AUDIO_EXTENSIONS)[number]
      ) ||
      candidate.size <= 0 ||
      candidate.size > DIRECT_AUDIO_LIMIT
    ) {
      setState('error');
      setMessage('Choose an MP3, M4A, or WAV file up to 50 MB.');
      return;
    }
    setFile(candidate);
    setState('idle');
    setMessage('File selected. Add the details people will see.');
  };

  const requestLocation = () =>
    new Promise<{ coords: { latitude: number; longitude: number } }>(
      (resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error('Location is not available in this browser.'));
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (position) => resolve({ coords: position.coords }),
          () => reject(new Error('Location permission was not granted.')),
          { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 }
        );
      }
    );

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file || !title.trim() || !artistName.trim()) {
      setState('error');
      setMessage('Choose an audio file and enter a title and artist.');
      return;
    }
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const result = await publishDirectAudio({
        file,
        metadata: { title, artistName, albumName, genre, caption, explicit },
        signal: controller.signal,
        onStage: (next) => {
          setState(next);
          setMessage(stageLabels[next]);
        },
      });
      if (nearby) {
        setState('nearby');
        setMessage('Requesting your location for the separate Nearby share…');
        const position = await requestLocation();
        await authenticatedJson(API_ENDPOINTS.shareNearby, {
          shareId: result.share.id,
          trackId: result.trackId,
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          consent: true,
        });
      }
      setPublishedTrack(result.trackId);
      setState('done');
      setStep(3);
      setMessage(
        nearby
          ? 'Track published and explicitly shared nearby.'
          : 'Track published. No location was attached.'
      );
    } catch (error) {
      if ((error as DOMException)?.name === 'AbortError') {
        setState('cancelled');
        setMessage(
          'Upload cancelled. The selected file stayed on this device.'
        );
      } else {
        setState('error');
        setMessage(
          error instanceof Error
            ? error.message
            : 'The upload could not be completed.'
        );
      }
    } finally {
      controllerRef.current = null;
    }
  };

  const busy = [
    'checking',
    'hashing',
    'authorizing',
    'uploading',
    'processing',
    'publishing',
    'nearby',
  ].includes(state);
  return (
    <div className="lmlt-page lmlt-upload-page">
      <header className="lmlt-page-header">
        <span className="lmlt-eyebrow">
          <FiUploadCloud /> Secure music publishing
        </span>
        <h1>Share your music</h1>
        <p>
          Ported from the Limelight app&rsquo;s private-ingress flow: local
          bytes are checked, normalized server-side, and bound to the
          authenticated owner before publication.
        </p>
      </header>
      <ol className="lmlt-stepper" aria-label="Upload steps">
        <li className={step >= 1 ? 'is-active' : ''}>
          <span>1</span>Details
        </li>
        <li className={step >= 2 ? 'is-active' : ''}>
          <span>2</span>File & privacy
        </li>
        <li className={step >= 3 ? 'is-active' : ''}>
          <span>3</span>Published
        </li>
      </ol>
      {step === 3 ? (
        <section className="lmlt-upload-success">
          <FiCheckCircle />
          <h2>&ldquo;{title}&rdquo; is on Limelight</h2>
          <p>{message}</p>
          {publishedTrack && (
            <Link
              className="lmlt-gradient-button"
              href={`/songs/${publishedTrack}`}
            >
              View track
            </Link>
          )}
        </section>
      ) : (
        <form className="lmlt-upload-layout" onSubmit={submit}>
          <section className="lmlt-upload-form">
            {step === 1 ? (
              <>
                <label>
                  <span>Track title</span>
                  <input
                    maxLength={100}
                    required
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                  />
                </label>
                <label>
                  <span>Artist name</span>
                  <input
                    maxLength={100}
                    required
                    value={artistName}
                    onChange={(event) => setArtistName(event.target.value)}
                  />
                </label>
                <label>
                  <span>
                    Album <small>optional</small>
                  </span>
                  <input
                    maxLength={100}
                    value={albumName}
                    onChange={(event) => setAlbumName(event.target.value)}
                  />
                </label>
                <label>
                  <span>
                    Caption <small>optional</small>
                  </span>
                  <textarea
                    maxLength={280}
                    rows={4}
                    value={caption}
                    onChange={(event) => setCaption(event.target.value)}
                  />
                </label>
                <button
                  className="lmlt-gradient-button"
                  type="button"
                  disabled={!title.trim() || !artistName.trim()}
                  onClick={() => setStep(2)}
                >
                  Next
                </button>
              </>
            ) : (
              <>
                <label className="lmlt-file-picker">
                  <FiMusic />
                  <span>
                    <b>{file?.name || 'Choose audio'}</b>
                    <small>MP3, M4A, or WAV · maximum 50 MB</small>
                  </span>
                  <input
                    accept=".mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/wav"
                    type="file"
                    onChange={(event) =>
                      chooseAudio(event.target.files?.[0] || null)
                    }
                  />
                </label>
                <div>
                  <span className="lmlt-field-title">Genre</span>
                  <div className="lmlt-genre-picker">
                    {genres.map((item) => (
                      <button
                        type="button"
                        className={genre === item ? 'is-active' : ''}
                        onClick={() => setGenre(genre === item ? '' : item)}
                        key={item}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="lmlt-toggle-row">
                  <span>
                    <b>Explicit</b>
                    <small>Mark explicit lyrics accurately.</small>
                  </span>
                  <input
                    type="checkbox"
                    checked={explicit}
                    onChange={(event) => setExplicit(event.target.checked)}
                  />
                </label>
                <label className="lmlt-toggle-row">
                  <span>
                    <b>Add to Nearby</b>
                    <small>
                      A separate one-time location prompt appears only after
                      secure processing succeeds.
                    </small>
                  </span>
                  <input
                    type="checkbox"
                    checked={nearby}
                    onChange={(event) => setNearby(event.target.checked)}
                  />
                </label>
                <div className="lmlt-upload-security">
                  <FiLock />
                  <p>
                    <b>Private ingress</b>
                    <span>
                      The source file is not made public. A normalized playback
                      asset is published only after owner-bound processing
                      confirms it.
                    </span>
                  </p>
                </div>
                <div className="lmlt-upload-buttons">
                  <button
                    className="lmlt-secondary-button"
                    type="button"
                    disabled={busy}
                    onClick={() => setStep(1)}
                  >
                    Previous
                  </button>
                  <button
                    className="lmlt-gradient-button"
                    type="submit"
                    disabled={busy || !file}
                  >
                    {busy ? 'Working…' : 'Upload and publish'}
                  </button>
                  {busy && (
                    <button
                      className="lmlt-secondary-button"
                      type="button"
                      onClick={() => controllerRef.current?.abort()}
                    >
                      <FiX /> Cancel
                    </button>
                  )}
                </div>
                <p
                  className={`lmlt-status ${
                    state === 'error'
                      ? 'error'
                      : state === 'done'
                      ? 'success'
                      : 'neutral'
                  }`}
                  role="status"
                >
                  {message}
                </p>
              </>
            )}
          </section>
          <aside className="lmlt-upload-preview">
            <div className="lmlt-upload-preview-art">
              {coverPreview ? (
                <img src={coverPreview} alt="Local cover preview" />
              ) : (
                <FiFile />
              )}
              <label>
                <span>
                  {coverFile
                    ? 'Change local cover preview'
                    : 'Add local cover preview'}
                </span>
                <input
                  accept="image/*"
                  type="file"
                  onChange={(event) =>
                    setCoverFile(event.target.files?.[0] || null)
                  }
                />
              </label>
            </div>
            <span className="lmlt-eyebrow">Release preview</span>
            <h2>{title || 'Track title'}</h2>
            <p>{artistName || 'Artist name'}</p>
            {genre && <span className="lmlt-preview-genre">{genre}</span>}
            <small>
              Artwork is preview-only in this step and is not uploaded with the
              audio.
            </small>
            {nearby && (
              <span className="lmlt-upload-nearby">
                <FiMapPin /> Nearby opt-in selected
              </span>
            )}
          </aside>
        </form>
      )}
    </div>
  );
}
