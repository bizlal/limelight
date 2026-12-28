import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { FiMenu, FiSearch, FiX } from 'react-icons/fi';
import { MusicPlayer } from '../../features/playback/MusicPlayer';
import { WalletControl } from '../providers/WalletControl';
import { MOBILE_NAVIGATION, PRIMARY_NAVIGATION } from './navigation';

interface AppShellProps {
  children: ReactNode;
  title?: string;
  description?: string;
}

export function AppShell({ children, title, description }: AppShellProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const menuCloseRef = useRef<HTMLButtonElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const tickerRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const playerSurfaceRef = useRef<HTMLDivElement>(null);
  const skipLinkRef = useRef<HTMLAnchorElement>(null);
  const pageTitle = title ? `${title} | Limelight Music` : 'Limelight Music';

  useEffect(() => setMenuOpen(false), [router.asPath]);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const previousFocus = document.activeElement as HTMLElement | null;
    const menuTrigger = menuTriggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const surfaces = [
      skipLinkRef.current,
      navRef.current,
      tickerRef.current,
      mainRef.current,
      playerSurfaceRef.current,
    ].filter(Boolean) as HTMLElement[];
    surfaces.forEach((surface) => {
      surface.setAttribute('inert', '');
      surface.setAttribute('aria-hidden', 'true');
    });
    menuCloseRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !menuRef.current) return;
      const focusable = Array.from(
        menuRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) {
        event.preventDefault();
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      surfaces.forEach((surface) => {
        surface.removeAttribute('inert');
        surface.removeAttribute('aria-hidden');
      });
      document.body.style.overflow = previousOverflow;
      (menuTrigger || previousFocus)?.focus();
    };
  }, [menuOpen]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchTerm.trim();
    if (query) void router.push(`/search/${encodeURIComponent(query)}`);
  };

  return (
    <div className="lmlt-app" data-limelight-shell>
      <Head>
        <title>{pageTitle}</title>
        <meta
          name="description"
          content={
            description ||
            'Discover, share, and support independent music on Limelight.'
          }
        />
        <meta name="theme-color" content="#111111" />
      </Head>
      <a ref={skipLinkRef} className="lmlt-skip-link" href="#lmlt-main">
        Skip to content
      </a>
      <header className="lmlt-nav" ref={navRef}>
        <Link className="lmlt-brand" href="/" aria-label="Limelight Music home">
          <img src="/limelight/logo-mark.png" alt="" />
          <span>
            <strong>limelight music</strong>
            <small>beta v1.0</small>
          </span>
        </Link>
        <form className="lmlt-search-box" onSubmit={submitSearch} role="search">
          <FiSearch aria-hidden="true" />
          <label className="lmlt-sr-only" htmlFor="global-music-search">
            Search music
          </label>
          <input
            autoComplete="off"
            id="global-music-search"
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search artists and tracks"
            spellCheck="false"
            value={searchTerm}
          />
        </form>
        <nav className="lmlt-desktop-links" aria-label="Primary navigation">
          {PRIMARY_NAVIGATION.map((item) => (
            <Link
              className={router.pathname === item.href ? 'is-active' : ''}
              href={item.href}
              key={item.href}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="lmlt-nav-actions">
          <Link className="lmlt-token-pill" href="/token">
            <img src="/limelight/lmlt.jpg" alt="" /> LMLT
          </Link>
          <WalletControl className="lmlt-connect-button" />
          <button
            ref={menuTriggerRef}
            className="lmlt-menu-button"
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            <FiMenu aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="lmlt-ticker" role="status" ref={tickerRef}>
        <div>
          <span>
            <b>Protocol preview</b> On-chain artist markets appear after a
            supported network and reviewed deployment are configured.
          </span>
          <span aria-hidden="true">
            <b>Music sharing</b> Share links now; authenticated publishing stays
            account-scoped.
          </span>
        </div>
      </div>

      {menuOpen && (
        <div
          ref={menuRef}
          className="lmlt-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <header>
            <Link className="lmlt-brand" href="/">
              <img src="/limelight/logo-mark.png" alt="" />
              <span>
                <strong>limelight music</strong>
                <small>beta v1.0</small>
              </span>
            </Link>
            <button
              ref={menuCloseRef}
              className="lmlt-icon-button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
            >
              <FiX />
            </button>
          </header>
          <form
            className="lmlt-mobile-search"
            onSubmit={submitSearch}
            role="search"
          >
            <FiSearch aria-hidden="true" />
            <input
              aria-label="Search artists and tracks"
              autoComplete="off"
              placeholder="Search artists and tracks"
              spellCheck="false"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </form>
          <nav aria-label="Mobile navigation">
            {MOBILE_NAVIGATION.map((item) => (
              <Link href={item.href} key={item.href}>
                {item.label}
                <span aria-hidden="true">↗</span>
              </Link>
            ))}
          </nav>
          <div className="lmlt-mobile-actions">
            <Link className="lmlt-token-pill" href="/token">
              <img src="/limelight/lmlt.jpg" alt="" /> LMLT protocol
            </Link>
            <WalletControl
              className="lmlt-connect-button"
              connectedLabel="connected"
            />
          </div>
        </div>
      )}

      <main id="lmlt-main" className="lmlt-main" ref={mainRef}>
        {children}
      </main>
      <div ref={playerSurfaceRef}>
        <MusicPlayer />
      </div>
    </div>
  );
}
