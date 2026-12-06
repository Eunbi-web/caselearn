// A reusable 3D carnival carousel. Each card is a lit pavilion window that
// orbits a ring; drag, swipe, scroll, use the arrows or the keyboard, and
// select a card. It carries the site menu on every page and the course
// journals on the courses page.

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DEFAULT_QUOTES, resetQuotes, saveQuotes, useQuotes, useQuoteStorageMode } from '../state/quotes';

export type Pavilion = {
  to: string;
  label: string;
  kicker: string;
  icon: string;
};

export type CarouselItem = {
  id: string;
  label: string;
  kicker: string;
  icon: React.ReactNode;
  current?: boolean;
  enterLabel?: string;
};

export const PAVILIONS: Pavilion[] = [
  { to: '/', label: 'Homepage', kicker: 'Grand Pavilion', icon: '🎪' },
  { to: '/profile', label: 'Profile', kicker: 'The Oracle Tent', icon: '🔮' },
  { to: '/courses', label: 'Course Journals', kicker: 'Moonlit Carousel', icon: '🎠' },
  { to: '/artworks', label: 'Personal Portfolio', kicker: 'Celestia Ferris', icon: '🎡' },
  { to: '/visual-journal', label: 'Visual Journal', kicker: 'Mirror Mirage', icon: '🎭' },
];

const CHIME_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export const isCurrentPath = (to: string, currentPath: string) =>
  to === '/' ? currentPath === '/' : currentPath.startsWith(to) || (to === '/artworks' && currentPath.startsWith('/portfolio'));

type Props = {
  items: CarouselItem[];
  onSelect: (item: CarouselItem) => void;
  /** inline sits in a page; overlay fills the full-screen menu */
  variant?: 'inline' | 'overlay';
  ariaLabel?: string;
  hint?: string;
};

export function CarnivalCarousel({ items, onSelect, variant = 'inline', ariaLabel = 'Carnival carousel', hint }: Props) {
  const step = 360 / Math.max(items.length, 1);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const currentRef = useRef(0);
  const targetRef = useRef(0);
  const frontRef = useRef(0);
  const dragRef = useRef(false);
  const capturedRef = useRef(false);
  const pausedRef = useRef(false);
  const movedRef = useRef(0);
  const prevXRef = useRef(0);
  const velocityRef = useRef(0);
  const lastChimeRef = useRef(0);
  const audioRef = useRef<AudioContext | null>(null);
  const mutedRef = useRef(false);
  const rafRef = useRef(0);
  const reduceMotionRef = useRef(false);

  const [radius, setRadius] = useState(280);
  const [front, setFront] = useState(0);
  const [muted, setMuted] = useState(false);
  const [burst, setBurst] = useState(0);

  mutedRef.current = muted;

  /* ---- sound: a tiny glass chime, only after a real gesture ----------- */
  const playChime = useCallback((freq?: number) => {
    if (mutedRef.current) return;
    const now = performance.now();
    if (now - lastChimeRef.current < 95) return;
    lastChimeRef.current = now;
    try {
      if (!audioRef.current) {
        const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioRef.current = new Ctor();
      }
      const ctx = audioRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const pitch = freq ?? CHIME_SCALE[Math.floor(Math.random() * CHIME_SCALE.length)];
      const start = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.045, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.15);
    } catch {
      /* audio is a garnish — never block the ride */
    }
  }, []);

  /* ---- measure a card so the ring never overlaps ---------------------- */
  useEffect(() => {
    const measure = () => {
      const first = slotRefs.current[0];
      if (!first) return;
      const width = first.offsetWidth || 280;
      setRadius(Math.round(width / 2 / Math.tan(Math.PI / Math.max(items.length, 1)) + width * 0.2));
    };
    measure();
    const observer = new ResizeObserver(measure);
    slotRefs.current.forEach((slot) => slot && observer.observe(slot));
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [items.length]);

  /* ---- the ring itself ------------------------------------------------ */
  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduceMotionRef.current = motionQuery.matches;
    const onMotionChange = () => { reduceMotionRef.current = motionQuery.matches; };
    motionQuery.addEventListener?.('change', onMotionChange);

    const tick = () => {
      if (!dragRef.current && !pausedRef.current && !reduceMotionRef.current) targetRef.current += 0.045;
      const delta = targetRef.current - currentRef.current;
      currentRef.current += delta * 0.08;
      if (trackRef.current) {
        trackRef.current.style.transform = `rotateY(${currentRef.current}deg)`;
      }

      let bestIndex = frontRef.current;
      let bestDistance = Number.POSITIVE_INFINITY;
      slotRefs.current.forEach((slot, index) => {
        if (!slot) return;
        const angle = (((currentRef.current + index * step) % 360) + 360) % 360;
        const distance = Math.min(angle, 360 - angle);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestIndex = index;
        }
      });
      if (bestIndex !== frontRef.current) {
        frontRef.current = bestIndex;
        setFront(bestIndex);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafRef.current);
      motionQuery.removeEventListener?.('change', onMotionChange);
    };
  }, [step]);

  const rotateBy = useCallback((direction: number) => {
    targetRef.current = currentRef.current + direction * step;
    playChime(direction > 0 ? 659.25 : 523.25);
  }, [playChime, step]);

  const jumpTo = useCallback((index: number) => {
    const desired = -index * step;
    const current = currentRef.current;
    const turns = Math.round((current - desired) / 360);
    targetRef.current = desired + turns * 360;
    playChime(783.99);
  }, [playChime, step]);

  /* ---- drag / swipe --------------------------------------------------- */
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    dragRef.current = true;
    capturedRef.current = false;
    movedRef.current = 0;
    velocityRef.current = 0;
    prevXRef.current = event.clientX;
    stageRef.current?.classList.add('is-dragging');
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = event.clientX - prevXRef.current;
    prevXRef.current = event.clientX;
    movedRef.current += Math.abs(dx);
    if (Math.abs(dx) < 0.6) return;
    // capture only once this is clearly a drag — capturing on pointerdown
    // would retarget the click and stop pavilion cards from opening
    if (!capturedRef.current && movedRef.current > 6) {
      capturedRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    targetRef.current += dx * 0.34;
    velocityRef.current = dx;
    playChime();
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = false;
    stageRef.current?.classList.remove('is-dragging');
    if (capturedRef.current && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    capturedRef.current = false;
    if (movedRef.current < 6) return; // a tap: let the card's click through
    targetRef.current += velocityRef.current * 2.6;
    // settle with a card face-on, like the wheel clicking into place
    targetRef.current = Math.round(targetRef.current / step) * step;
  };

  /* ---- wheel ---------------------------------------------------------- */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
      // spin with the wheel but let the page keep scrolling — never trap
      // the visitor inside the hero
      targetRef.current -= event.deltaY * 0.13;
      playChime();
    };
    stage.addEventListener('wheel', onWheel, { passive: true });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [playChime]);

  /* ---- keyboard ------------------------------------------------------- */
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      rotateBy(1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      rotateBy(-1);
    } else if (event.key === 'Enter' && event.target === stageRef.current) {
      event.preventDefault();
      onSelect(items[frontRef.current]);
    }
  };

  const enter = (item: CarouselItem) => {
    if (movedRef.current > 9) return; // that was a drag, not a click
    playChime(1046.5);
    setBurst((value) => value + 1);
    window.setTimeout(() => onSelect(item), 120);
  };

  return (
    <div className={`carnival-carousel carnival-carousel-${variant}`}>
      <div
        className="carnival-stage"
        ref={stageRef}
        role="group"
        aria-roledescription="carousel"
        aria-label={ariaLabel}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerEnter={() => { pausedRef.current = true; }}
        onPointerLeave={() => { pausedRef.current = false; }}
        onFocus={() => { pausedRef.current = true; }}
        onBlur={() => { pausedRef.current = false; }}
        onKeyDown={onKeyDown}
      >
        <div className="carnival-ring" />
        <div className="carnival-track" ref={trackRef}>
          {items.map((item, index) => (
            <div
              key={item.id}
              ref={(node) => { slotRefs.current[index] = node; }}
              className={`pav-slot ${front === index ? 'is-front' : ''}`}
              style={{ transform: `rotateY(${index * step}deg) translateZ(${radius}px)` }}
            >
              <button
                type="button"
                className={`pav-card ${item.current ? 'is-current' : ''}`}
                onClick={() => enter(item)}
                aria-label={item.current ? `${item.label} — you are here` : `Enter ${item.label}`}
                aria-current={item.current ? 'page' : undefined}
              >
                <span className="pav-arch" aria-hidden="true" />
                <span className="pav-icon" aria-hidden="true">{item.icon}</span>
                <span className="pav-kicker">{item.kicker}</span>
                <span className="pav-title">{item.label}</span>
                <span className="pav-enter">{item.current ? 'you are here ✦' : item.enterLabel ?? 'enter the pavilion →'}</span>
              </button>
            </div>
          ))}
        </div>
        {burst > 0 && (
          <span className="pav-burst" key={burst} aria-hidden="true">
            {Array.from({ length: 12 }, (_, index) => (
              <span key={index} style={{ '--a': `${index * 30}deg`, '--d': `${1 + (index % 3) * 0.18}` } as React.CSSProperties} />
            ))}
          </span>
        )}
      </div>

      <div className="carnival-controls">
        <button type="button" className="carn-nav-btn" onClick={() => rotateBy(1)} aria-label="Previous pavilion">←</button>
        <div className="carn-dots" role="tablist" aria-label="Choose a card">
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={front === index}
              aria-label={item.label}
              className={`carn-dot ${front === index ? 'is-on' : ''}`}
              onClick={() => jumpTo(index)}
            />
          ))}
        </div>
        <button type="button" className="carn-nav-btn" onClick={() => rotateBy(-1)} aria-label="Next pavilion">→</button>
        <button
          type="button"
          className="carn-audio"
          aria-pressed={!muted}
          onClick={() => {
            setMuted(!muted);
            if (muted) window.setTimeout(() => playChime(880), 0);
          }}
        >
          <span aria-hidden="true">{muted ? '🔇' : '✨'}</span>
          {muted ? 'sound off' : 'sound on'}
        </button>
      </div>
      <p className="carn-hint">{hint ?? 'drag · scroll · arrow keys — then step through a window'}</p>
    </div>
  );
}

/** Settings overlay, opened from the gear in the top bar.
    The Quotes tab edits the homepage lines; Pavilions keeps the page carousel. */
export function CarnivalMenu({ currentPath, navigate, onClose }: { currentPath: string; navigate: (to: string) => void; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const quotesListRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<'quotes' | 'nav'>('quotes');
  const quotes = useQuotes();
  const [draft, setDraft] = useState<string[]>(quotes);
  const storageMode = useQuoteStorageMode();
  const [note, setNote] = useState('');
  const items: CarouselItem[] = PAVILIONS.map((pavilion) => ({
    id: pavilion.to,
    label: pavilion.label,
    kicker: pavilion.kicker,
    icon: pavilion.icon,
    current: isCurrentPath(pavilion.to, currentPath),
  }));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const canSave = draft.some((quote) => quote.trim().length > 0);

  const addQuote = () => {
    setDraft([...draft, '']);
    setNote('');
    requestAnimationFrame(() => {
      const list = quotesListRef.current;
      if (!list) return;
      list.scrollTop = list.scrollHeight;
      const fields = list.querySelectorAll<HTMLTextAreaElement>('.quote-field');
      fields[fields.length - 1]?.focus();
    });
  };

  const save = () => {
    const clean = draft.map((quote) => quote.trim()).filter(Boolean);
    if (!clean.length) return;
    saveQuotes(clean);
    setDraft(clean);
    setNote('quotes saved');
  };

  const restoreDefaults = () => {
    if (!window.confirm('Restore the built-in quotes? Your custom edits will be removed.')) return;
    resetQuotes();
    setDraft(DEFAULT_QUOTES.slice());
    setNote('defaults restored');
  };

  return createPortal(
    <div className="carnival-overlay" role="dialog" aria-modal="true" aria-label="Settings and navigation">
      <div className="carnival-overlay-inner">
        <button type="button" className="carnival-overlay-close" ref={closeRef} onClick={onClose}>✕ close</button>
        <h2 className="carnival-overlay-title">{tab === 'quotes' ? 'Quotes' : 'The Midway'}</h2>

        <div className="carnival-tabs" role="tablist" aria-label="Settings view">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'quotes'}
            className={`carnival-tab ${tab === 'quotes' ? 'is-on' : ''}`}
            onClick={() => setTab('quotes')}
          >
            ✎ Quotes
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'nav'}
            className={`carnival-tab ${tab === 'nav' ? 'is-on' : ''}`}
            onClick={() => setTab('nav')}
          >
            Pavilions
          </button>
        </div>

        {tab === 'quotes' ? (
          <div className="quotes-editor">
            <p className="quotes-hint">these lines appear at random under the homepage hint — edit them, add your own, or remove the ones you don’t want.</p>
            <div className="quotes-list" ref={quotesListRef}>
              {draft.map((quote, index) => (
                <div className="quote-row" key={index}>
                  <span className="quote-index">{String(index + 1).padStart(2, '0')}</span>
                  <textarea
                    className="quote-field"
                    value={quote}
                    rows={2}
                    maxLength={220}
                    placeholder="write a line…"
                    aria-label={`Quote ${index + 1}`}
                    onChange={(event) => {
                      const next = [...draft];
                      next[index] = event.target.value;
                      setDraft(next);
                      setNote('');
                    }}
                  />
                  <button
                    type="button"
                    className="quote-remove"
                    onClick={() => {
                      if (draft.length <= 1) return;
                      setDraft(draft.filter((_, row) => row !== index));
                      setNote('');
                    }}
                    disabled={draft.length <= 1}
                    aria-label="Remove this quote"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <div className="quotes-actions">
              <button type="button" className="btn btn-solid" onClick={addQuote}>
                + add quote
              </button>
              <button type="button" className="btn btn-solid" onClick={save} disabled={!canSave}>
                Save quotes ✓
              </button>
              <button type="button" className="btn" onClick={restoreDefaults}>
                restore defaults
              </button>
            </div>
            {note && <p className="quotes-note" role="status">{note}</p>}
            <p className="quotes-storage-hint">{storageMode === 'site' ? 'these edits are saved to the site' : 'these edits are saved in this browser'}</p>
          </div>
        ) : (
          <CarnivalCarousel
            variant="overlay"
            items={items}
            ariaLabel="Site pavilions — use the arrow keys to spin, Enter to open the front pavilion"
            onSelect={(item) => { onClose(); navigate(item.id); }}
          />
        )}
      </div>
    </div>,
    document.body,
  );
}
