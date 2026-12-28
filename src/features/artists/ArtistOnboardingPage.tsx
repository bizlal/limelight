import { FormEvent, useState } from 'react';
import { FiCheckCircle, FiLock, FiMusic, FiShield } from 'react-icons/fi';

const genres = [
  'Afrobeat',
  'Alternative',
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

export function ArtistOnboardingPage() {
  const [genre, setGenre] = useState('');
  const [status, setStatus] = useState(
    'Sign in with a complete artist profile to request review.'
  );
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(
      'Artist authorization is not configured in this environment. No profile or token was created.'
    );
  };
  return (
    <div className="lmlt-page lmlt-create-profile-page">
      <header className="lmlt-page-header">
        <span className="lmlt-eyebrow">
          <FiMusic /> Artist onboarding
        </span>
        <h1>Bring your artist identity to Limelight</h1>
        <p>
          Create the public artist layer first. Token eligibility remains a
          separate, current, human-reviewed authorization and is never inferred
          from this form.
        </p>
      </header>
      <form className="lmlt-profile-form" onSubmit={submit}>
        <label>
          <span>Artist name</span>
          <input maxLength={100} name="artistName" required />
        </label>
        <label>
          <span>Artist handle</span>
          <input
            autoCapitalize="none"
            autoCorrect="off"
            maxLength={32}
            name="handle"
            pattern="[a-z0-9._-]+"
            required
          />
          <small>Used in your public Limelight profile URL.</small>
        </label>
        <label>
          <span>Bio</span>
          <textarea maxLength={280} name="bio" rows={4} />
        </label>
        <label>
          <span>
            Hometown <small>optional, public</small>
          </span>
          <input maxLength={100} name="hometown" />
        </label>
        <fieldset>
          <legend>Primary genre</legend>
          <div className="lmlt-genre-picker">
            {genres.map((item) => (
              <button
                className={genre === item ? 'is-active' : ''}
                key={item}
                onClick={() => setGenre(item)}
                type="button"
              >
                {item}
              </button>
            ))}
          </div>
        </fieldset>
        <label>
          <span>Official website</span>
          <input
            inputMode="url"
            name="website"
            placeholder="https://"
            type="url"
          />
        </label>
        <div className="lmlt-artist-gates">
          <div>
            <FiCheckCircle />
            <span>
              <b>Public artist profile</b>
              <small>Profile and music attribution</small>
            </span>
          </div>
          <div>
            <FiShield />
            <span>
              <b>Identity review</b>
              <small>Ownership and artist authorization</small>
            </span>
          </div>
          <div>
            <FiLock />
            <span>
              <b>Protocol eligibility</b>
              <small>Separate review; locked by default</small>
            </span>
          </div>
        </div>
        <button className="lmlt-gradient-button" type="submit">
          Request artist profile
        </button>
        <p className="lmlt-status neutral" role="status">
          {status}
        </p>
      </form>
    </div>
  );
}
