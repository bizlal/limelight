import { FormEvent, useState } from 'react';
import { FiImage, FiLock, FiUser } from 'react-icons/fi';

const roles = ['Artist', 'Producer', 'Music Fan'] as const;

export function CreateProfilePage() {
  const [selectedRoles, setSelectedRoles] = useState<string[]>(['Music Fan']);
  const [status, setStatus] = useState(
    'Sign in to save a profile. Your music account identity is separate from your wallet address.'
  );
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(
      'Profile writes are unavailable until a signed-in Limelight account is verified. Nothing was saved.'
    );
  };
  return (
    <div className="lmlt-page lmlt-create-profile-page">
      <header className="lmlt-page-header">
        <span className="lmlt-eyebrow">
          <FiUser /> Your public identity
        </span>
        <h1>Create your profile</h1>
        <p>
          Choose what music fans can see. Private account and wallet data are
          never copied into your public profile automatically.
        </p>
      </header>
      <form className="lmlt-profile-form" onSubmit={submit}>
        <div className="lmlt-form-art">
          <div>
            <FiImage />
            <span>Header image</span>
          </div>
          <div>
            <FiUser />
            <span>Profile image</span>
          </div>
        </div>
        <label>
          <span>Username</span>
          <input
            autoCapitalize="none"
            autoCorrect="off"
            maxLength={32}
            name="username"
            pattern="[a-z0-9._-]+"
            placeholder="yourname"
            required
          />
          <small>
            Lowercase letters, numbers, periods, underscores, and hyphens.
          </small>
        </label>
        <label>
          <span>Display name</span>
          <input
            maxLength={80}
            name="displayName"
            placeholder="Your name"
            required
          />
        </label>
        <label>
          <span>Bio</span>
          <textarea
            maxLength={280}
            name="description"
            placeholder="Tell people about your sound"
            rows={4}
          />
        </label>
        <fieldset>
          <legend>Profile type</legend>
          <div className="lmlt-role-picker">
            {roles.map((role) => (
              <label key={role}>
                <input
                  type="checkbox"
                  checked={selectedRoles.includes(role)}
                  onChange={(event) =>
                    setSelectedRoles((current) =>
                      event.target.checked
                        ? [...new Set([...current, role])]
                        : current.filter((item) => item !== role)
                    )
                  }
                />
                <span>{role}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          <span>Website</span>
          <input
            inputMode="url"
            name="website"
            placeholder="https://"
            type="url"
          />
        </label>
        <div className="lmlt-form-privacy">
          <FiLock />
          <p>
            <b>Fail-closed privacy</b>
            <span>
              Wall, vesting, likes, and collectibles stay private until you
              explicitly publish them.
            </span>
          </p>
        </div>
        <button className="lmlt-gradient-button" type="submit">
          Create profile
        </button>
        <p className="lmlt-status neutral" role="status">
          {status}
        </p>
      </form>
    </div>
  );
}
