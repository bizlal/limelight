import { useRouter } from 'next/router';
import { useMemo, useState } from 'react';
import {
  FiArrowLeft,
  FiBell,
  FiCheckCircle,
  FiCopy,
  FiGlobe,
  FiHeart,
  FiLock,
  FiMessageCircle,
  FiMoreHorizontal,
  FiSend,
  FiUserPlus,
} from 'react-icons/fi';
import {
  FaApple,
  FaInstagram,
  FaSpotify,
  FaTiktok,
  FaYoutube,
} from 'react-icons/fa';
import { catalogApi } from '../catalog/api';
import { createPreviewProfile } from '../catalog/previewData';
import { TrackCard } from '../catalog/TrackCard';
import type { ProfileSummary } from '../catalog/types';
import { useRemoteData } from '../catalog/useRemoteData';
import { EmptyState } from '../../shared/ui/AsyncState';
import { PreviewBadge } from '../../shared/ui/PreviewBadge';

const tabs = [
  'Wall',
  'Vesting',
  'Releases',
  'Collectibles',
  'Repost',
  'Likes',
] as const;
type ProfileTab = (typeof tabs)[number];

const socialIcons = {
  spotify: FaSpotify,
  appleMusic: FaApple,
  youtube: FaYoutube,
  instagram: FaInstagram,
  x: FiGlobe,
  tiktok: FaTiktok,
};

function safeExternalUrl(value?: string) {
  if (!value) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(value)
      ? value
      : `https://${value}`;
    const url = new URL(withProtocol);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

function shortMetric(value: number) {
  return Intl.NumberFormat('en', {
    notation: value > 999 ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  }).format(value);
}

interface ProfileExperienceProps {
  profile: ProfileSummary;
  preview?: boolean;
  discognizer?: boolean;
}

export function ProfileExperience({
  profile,
  preview = false,
  discognizer = false,
}: ProfileExperienceProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ProfileTab>('Wall');
  const [copied, setCopied] = useState(false);
  const visibility = profile.visibility || {};
  const canManage = !preview && Boolean(profile.viewer?.canManage);
  const canPost = !preview && Boolean(profile.viewer?.canPost);
  const isTabPublic = (tab: ProfileTab) => {
    if (tab === 'Wall' || tab === 'Releases')
      return visibility[tab.toLowerCase() as 'wall' | 'releases'] !== false;
    return (
      visibility[
        tab.toLowerCase() as 'vesting' | 'collectibles' | 'repost' | 'likes'
      ] === true
    );
  };
  const website = safeExternalUrl(profile.website);
  const copyProfile = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="lmlt-page lmlt-profile-page">
      <button className="lmlt-back-button" onClick={() => router.back()}>
        <FiArrowLeft /> Back
      </button>
      <section className="lmlt-profile-hero">
        <div className="lmlt-profile-badges">
          {profile.roles.map((role) => (
            <span key={role}>{role}</span>
          ))}
          {profile.label && <span>{profile.label}</span>}
          {discognizer && <span>Unlinked artist</span>}
          {preview && <PreviewBadge />}
        </div>
        <div className="lmlt-profile-cover">
          <img
            src={profile.headerUrl || '/limelight/profile-header.jpeg'}
            alt=""
          />
          <div className="lmlt-profile-cover-shade" />
          <div className="lmlt-equalizer" aria-hidden="true">
            {Array.from({ length: 32 }, (_, index) => (
              <i key={index} />
            ))}
          </div>
        </div>
        <div className="lmlt-profile-identity">
          <div className="lmlt-profile-avatar">
            <img
              src={profile.avatarUrl || '/limelight/lmlt.jpg'}
              alt={`${profile.displayName} profile`}
            />
            {profile.verified && (
              <FiCheckCircle aria-label="Verified profile" />
            )}
          </div>
          <div className="lmlt-profile-copy">
            <h1>{profile.displayName}</h1>
            <p>{profile.description || 'No public bio yet.'}</p>
            <div>
              <span>@{profile.handle}</span>
              {website && (
                <>
                  <span aria-hidden="true">|</span>
                  <a href={website} rel="noopener noreferrer" target="_blank">
                    {profile.website}
                  </a>
                </>
              )}
              <span aria-hidden="true">|</span>
              <span>{profile.joinedLabel || 'Joined Limelight'}</span>
            </div>
          </div>
        </div>
      </section>

      {discognizer && (
        <div className="lmlt-profile-notice">
          <div>
            <span className="lmlt-eyebrow">Discognizer</span>
            <h2>This artist is not linked to a Limelight account</h2>
            <p>
              Music links can open this public identity page, but private
              profile data, Apple Music browsing, and owner actions stay
              unavailable until the artist claims it.
            </p>
          </div>
          <button
            className="lmlt-secondary-button"
            onClick={() => void copyProfile()}
          >
            <FiCopy /> {copied ? 'Copied' : 'Share profile'}
          </button>
        </div>
      )}
      {preview && !discognizer && (
        <div className="lmlt-preview-notice">
          <PreviewBadge />
          <span>
            The profile service is unavailable, so this is a layout preview
            derived only from the requested handle.
          </span>
        </div>
      )}

      <section className="lmlt-profile-stats" aria-label="Profile statistics">
        <div>
          <b>{shortMetric(profile.releases)}</b>
          <span>Releases</span>
        </div>
        <div>
          <b>{profile.lmltBalance || '—'}</b>
          <span>LMLT tokens</span>
        </div>
        <div>
          <b>{shortMetric(profile.following)}</b>
          <span>Following</span>
        </div>
        <div>
          <b>{shortMetric(profile.followers)}</b>
          <span>Followers</span>
        </div>
      </section>

      <section className="lmlt-profile-actions">
        <div>
          {canManage ? (
            <button className="lmlt-secondary-button">Edit profile</button>
          ) : (
            <button
              className="lmlt-secondary-button"
              disabled={preview || discognizer}
            >
              <FiUserPlus /> Follow
            </button>
          )}
        </div>
        <div className="lmlt-profile-action-icons">
          <button
            className="lmlt-icon-button"
            disabled={!canManage}
            aria-label="Profile notifications"
          >
            <FiBell />
          </button>
          <button
            className="lmlt-icon-button"
            onClick={() => void copyProfile()}
            aria-label="Copy profile link"
          >
            {copied ? <FiCheckCircle /> : <FiMoreHorizontal />}
          </button>
        </div>
        <div className="lmlt-profile-socials">
          {Object.entries(profile.socialLinks || {}).map(([network, value]) => {
            const url = safeExternalUrl(value);
            const Icon = socialIcons[network as keyof typeof socialIcons];
            return url && Icon ? (
              <a
                key={network}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${profile.displayName} on ${network}`}
              >
                <Icon />
              </a>
            ) : null;
          })}
        </div>
      </section>

      <section className="lmlt-profile-content">
        <nav className="lmlt-profile-tabs" aria-label="Profile sections">
          {tabs.map((tab) => (
            <button
              key={tab}
              className={activeTab === tab ? 'is-active' : ''}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
              {!isTabPublic(tab) && tab !== 'Wall' && tab !== 'Releases' && (
                <FiLock aria-label="Private" />
              )}
            </button>
          ))}
        </nav>
        <div className="lmlt-profile-tab-panel" aria-live="polite">
          {activeTab === 'Wall' && (
            <WallTab
              canPost={canPost}
              profile={profile}
              preview={preview || discognizer}
            />
          )}
          {activeTab === 'Releases' &&
            (isTabPublic(activeTab) && profile.releasesList?.length ? (
              <div className="lmlt-card-grid">
                {profile.releasesList.map((track) => (
                  <TrackCard
                    key={track.id}
                    track={track}
                    queue={profile.releasesList || []}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No public releases"
                message="Published releases will appear here."
              />
            ))}
          {activeTab !== 'Wall' &&
            activeTab !== 'Releases' &&
            (!isTabPublic(activeTab) ? (
              <PrivateTab tab={activeTab} />
            ) : (
              <EmptyState
                title={`No ${activeTab.toLowerCase()} yet`}
                message={`Public ${activeTab.toLowerCase()} will appear here.`}
              />
            ))}
        </div>
      </section>
    </div>
  );
}

function WallTab({
  canPost,
  profile,
  preview,
}: {
  canPost: boolean;
  profile: ProfileSummary;
  preview: boolean;
}) {
  const [draft, setDraft] = useState('');
  return (
    <div className="lmlt-wall">
      <div className="lmlt-wall-composer">
        <img src="/limelight/lmlt.jpg" alt="" />
        <label className="lmlt-sr-only" htmlFor="profile-wall-draft">
          Write on the timeline
        </label>
        <input
          id="profile-wall-draft"
          disabled={!canPost}
          placeholder={
            canPost
              ? 'Write something on the timeline'
              : `Sign in with permission to post on @${profile.handle}’s wall`
          }
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button
          disabled={!canPost || !draft.trim()}
          aria-label="Post to timeline"
        >
          <FiSend />
        </button>
      </div>
      <EmptyState
        title={preview ? 'Wall preview' : 'The wall is quiet'}
        message={
          canPost
            ? 'Be the first to leave a public note.'
            : 'No public wall posts are available.'
        }
      />
      <div className="lmlt-wall-actions" aria-hidden="true">
        <FiHeart />
        <FiMessageCircle />
      </div>
    </div>
  );
}

function PrivateTab({ tab }: { tab: ProfileTab }) {
  return (
    <EmptyState
      title={`${tab} are not public`}
      message="This profile has not made this section public. Owner-only data stays hidden."
    />
  );
}

export function ProfilePage({ handle }: { handle: string }) {
  const remote = useRemoteData(
    (signal) => catalogApi.profile(handle, signal),
    `profile:${handle}`
  );
  const profile = useMemo(
    () => remote.data || createPreviewProfile(handle),
    [handle, remote.data]
  );
  return <ProfileExperience profile={profile} preview={!remote.data} />;
}

export function DiscognizerProfilePage({
  discognizerId,
}: {
  discognizerId: string;
}) {
  const safeId =
    discognizerId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36) || 'artist';
  const profile: ProfileSummary = {
    ...createPreviewProfile(`discognizer-${safeId}`),
    displayName: 'Unlinked artist',
    description: 'A Discognizer music identity waiting to be claimed.',
    roles: ['Artist'],
    label: 'Discognizer',
    visibility: {
      wall: false,
      releases: true,
      vesting: false,
      collectibles: false,
      repost: false,
      likes: false,
    },
  };
  return <ProfileExperience profile={profile} discognizer />;
}
