// Shared page furniture: the torn-paper SVG filter, navigation,
// paper footer and the hero blocks every page opens with.

import { useState } from 'react';

const BASE = import.meta.env.BASE_URL;

/** Hidden SVG defs — the rough edge filter used by .torn-title and .scrap-paper. */
export function TornFilter() {
  return (
    <svg aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}>
      <defs>
        <filter id="torn-edge">
          <feTurbulence type="fractalNoise" baseFrequency="0.014 0.05" numOctaves="4" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="10" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}

const NAV_ITEMS = [
  { label: 'Homepage', to: '/' },
  { label: 'Profile', to: '/profile' },
  { label: 'Course Journals', to: '/courses' },
  { label: 'Personal Portfolio', to: '/artworks' },
  { label: 'Visual Journal', to: '/visual-journal' },
];

export function Navigation({ currentPath, navigate, onOpenMenu }: { currentPath: string; navigate: (to: string) => void; onOpenMenu: () => void }) {
  const [open, setOpen] = useState(false);
  const isActive = (to: string) => (to === '/' ? currentPath === '/' : currentPath.startsWith(to) || (to === '/artworks' && currentPath.startsWith('/portfolio')));

  const go = (to: string) => (event: React.MouseEvent) => {
    event.preventDefault();
    setOpen(false);
    navigate(to);
  };

  return (
    <header className="site-header">
      <div className="nav-wrap sheet-pad">
        <div className="nav-shell">
          <a href="/" className="brand" onClick={go('/')}>
            <img className="brand-mark" src={`${BASE}photos/e-portfolio-icon.png`} alt="E-portfolio logo" />
            <span className="brand-name">E-portfolio</span>
            <span className="brand-spark" aria-hidden="true">✦</span>
          </a>
          <nav className={`main-nav ${open ? 'is-open' : ''}`} aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <a key={item.to} href={item.to} className={isActive(item.to) ? 'active' : ''} onClick={go(item.to)}>
                {item.label}
              </a>
            ))}
          </nav>
          <span className="nav-tools">
            <button type="button" className="menu-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
              PAGES {open ? '✕' : '☰'}
            </button>
            <button type="button" className="settings-toggle" onClick={onOpenMenu} aria-label="Settings" aria-haspopup="dialog" title="Settings">
              <svg className="settings-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="3.4" />
                <path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.3 5.3l1.85 1.85M16.85 16.85l1.85 1.85M18.7 5.3l-1.85 1.85M7.15 16.85 5.3 18.7" />
              </svg>
            </button>
          </span>
        </div>
      </div>
    </header>
  );
}

/** Page footer — text lines removed by request; kept as a hook for future content. */
export function Footer() {
  return null;
}

/** Hero block for inner pages: corner number sticker + kicker + huge title. */
export function PageHero({ num, kicker, title, sub, torn = false }: { num: string; kicker?: string; title: string; sub?: string; torn?: boolean }) {
  return (
    <div className="page-hero sheet-pad">
      <span className="page-num-corner">
        <span className="page-corner-num">
          <span className="num-sticker">{num}</span>
          <span aria-hidden="true">✳</span>
        </span>
      </span>
      {kicker && <p className="kicker">{kicker}</p>}
      {torn ? (
        <div style={{ marginTop: 16 }}>
          <span className="torn-title">
            <span className="torn-kicker" style={{ display: 'none' }}>{kicker}</span>
            <span className="display-title" style={{ display: 'block' }}>{title}</span>
            <span className="marker-bar" aria-hidden="true" />
          </span>
        </div>
      ) : (
        <h1 className="display-title" style={{ marginTop: 12 }}>{title}</h1>
      )}
      {sub && <p className="hero-sub">{sub}</p>}
    </div>
  );
}
