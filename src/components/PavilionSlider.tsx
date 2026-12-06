// The homepage menu in two states.
//
// idle   — a fanned deck of carnival tickets. It advances by itself every
//          few seconds: the front ticket slides back and the next comes
//          forward. Clicking the front ticket (or dragging the deck)
//          scatters the tickets outward.
// slider — the tickets reform as one continuous strip. Drag or scroll either
//          direction and the same five tickets keep cycling; click a ticket
//          to open its page. The ↻ control brings the idling deck back.

import { useCallback, useEffect, useRef, useState } from 'react';
import { PAVILIONS, isCurrentPath, type Pavilion } from './CarnivalCarousel';
import { useQuotes } from '../state/quotes';

let sessionQuote: string | null = null;

// random on open/refresh, but stable while the visitor browses the site
const pickOpeningQuote = (quotes: string[]): string => {
  if (!quotes.length) return '';
  if (sessionQuote && quotes.includes(sessionQuote)) return sessionQuote;
  const next = quotes[Math.floor(Math.random() * quotes.length)];
  sessionQuote = next;
  return next;
};

const LOOP_COPIES = 3;
const LOOP_TICKETS = Array.from({ length: LOOP_COPIES }, (_, copy) =>
  PAVILIONS.map((pavilion, index) => ({ pavilion, index, copy })),
).flat();

const IDLE_DELAY = 3600;
const SCATTER_MS = 640;

type ArtVariant = 'tent' | 'clown' | 'elephant' | 'seal' | 'lion';

const TICKET_ART: ArtVariant[] = ['tent', 'clown', 'elephant', 'seal', 'lion'];

function CircusArt({ variant }: { variant: ArtVariant }) {
  const common = {
    className: 'circus-art',
    viewBox: '0 0 64 64',
    'aria-hidden': true,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  if (variant === 'clown') {
    return (
      <svg {...common}>
        <path d="M22 18l-4-11 9 5 5-9 5 9 9-5-4 11" />
        <circle cx="32" cy="31" r="12" />
        <circle cx="27" cy="29" r="1.3" fill="currentColor" stroke="none" />
        <circle cx="37" cy="29" r="1.3" fill="currentColor" stroke="none" />
        <circle cx="32" cy="33" r="3" fill="var(--ticket-red)" stroke="none" />
        <path d="M25 37c2 4 12 4 14 0" />
        <path d="M19 45c4-3 22-3 26 0" />
        <path d="M13 19l4 2M51 19l-4 2" />
        <circle cx="23" cy="35" r="1.6" fill="var(--ticket-red)" stroke="none" />
        <circle cx="41" cy="35" r="1.6" fill="var(--ticket-red)" stroke="none" />
      </svg>
    );
  }

  if (variant === 'elephant') {
    return (
      <svg {...common}>
        <circle cx="33" cy="50" r="9" />
        <path d="M20 47c-4-8 0-16 8-18 6-2 12 1 14 7 1 3 1 7 1 10" />
        <path d="M43 46c5 1 8-2 7-7-1-4-4-5-7-4" />
        <path d="M24 29c-5-5-10-2-9 3 1 4 5 5 8 3" />
        <path d="M26 47v6M39 47v6" />
        <path d="M18 48c9-4 21-4 30 0" stroke="var(--ticket-red)" />
        <circle cx="40" cy="33" r="1.2" fill="currentColor" stroke="none" />
        <path d="M14 38l3 3M50 38l-3 3" />
        <path d="M49 11l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="var(--ticket-red)" stroke="none" />
      </svg>
    );
  }

  if (variant === 'seal') {
    return (
      <svg {...common}>
        <circle cx="32" cy="13" r="7" />
        <path d="M32 20v4" />
        <path d="M24 24c4-3 11-1 14 4 3 5 1 11-4 14-5 3-12 0-14-5-2-5 1-10 4-13Z" />
        <path d="M36 40c5 2 9 1 12-3" />
        <path d="M20 46c3-2 7-2 10 0" />
        <circle cx="28" cy="30" r="1.2" fill="currentColor" stroke="none" />
        <path d="M26 8l4 2M38 8l-4 2" stroke="var(--ticket-red)" />
        <path d="M20 26l3 2M44 26l-3 2" />
        <path d="M50 17l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="var(--ticket-red)" stroke="none" />
      </svg>
    );
  }

  if (variant === 'lion') {
    return (
      <svg {...common}>
        <circle cx="32" cy="34" r="11" />
        <path d="M32 23v-9M22 27l-7-6M42 27l7-6M18 34h-8M46 34h8M23 44l-5 6M41 44l5 6" />
        <path d="M24 22l2-4M40 22l-2-4" stroke="var(--ticket-red)" />
        <circle cx="28" cy="32" r="1.3" fill="currentColor" stroke="none" />
        <circle cx="36" cy="32" r="1.3" fill="currentColor" stroke="none" />
        <path d="M29 37h6M32 37v3M28 41c2 2 6 2 8 0" />
        <path d="M19 20l-3-3M45 20l3-3" stroke="var(--ticket-red)" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path d="M8 52 32 12 56 52Z" />
      <path d="M8 52c8-6 40-6 48 0" />
      <path d="M32 12v40" />
      <path d="M20 52l7-24M44 52l-7-24" stroke="var(--ticket-red)" />
      <path d="M32 12l-4-6M32 12l4-6" />
      <path d="M8 52h48" stroke="var(--ticket-red)" />
      <circle cx="32" cy="29" r="2" fill="var(--ticket-red)" stroke="none" />
    </svg>
  );
}

function TicketBody({ pavilion, index, enter }: { pavilion: Pavilion; index: number; enter: string }) {
  return (
    <>
      <span className="ticket-main">
        <span className="ticket-art" aria-hidden="true">
          <CircusArt variant={TICKET_ART[index]} />
        </span>
        <span className="ticket-copy">
          <span className="ticket-admit">Admit One</span>
          <span className="ticket-title">{pavilion.label}</span>
          <span className="ticket-sub">{pavilion.kicker}</span>
          <span className="ticket-enter">{enter}</span>
        </span>
      </span>
      <span className="ticket-stub" aria-hidden="true">
        <span className="ticket-ball" aria-hidden="true" />
        <span className="ticket-no">Nº 0{index + 1}</span>
        <span className="ticket-barcode-panel">
          <span className="ticket-barcode" />
          <span className="ticket-barcode-no">0{index + 1} 4482</span>
        </span>
      </span>
      <span className="ticket-perf" aria-hidden="true" />
    </>
  );
}

export function PavilionSlider({ currentPath, navigate }: { currentPath: string; navigate: (to: string) => void }) {
  const total = PAVILIONS.length;
  const quotes = useQuotes();
  const [quote, setQuote] = useState(() => pickOpeningQuote(quotes));
  const quoteSignature = quotes.join('\u0000');
  const quoteSignatureRef = useRef(quoteSignature);
  const [mode, setMode] = useState<'idle' | 'slider'>('idle');
  const [front, setFront] = useState(0);
  const [paused, setPaused] = useState(false);
  const [scattering, setScattering] = useState(false);
  const [sliderStart, setSliderStart] = useState(0);
  const [arriving, setArriving] = useState(false);
  const scatterTimer = useRef<number | null>(null);
  const scatteringRef = useRef(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef(0);
  const dragRef = useRef(false);
  const lastXRef = useRef(0);
  const movedRef = useRef(0);
  const velocityRef = useRef(0);
  const idlePointer = useRef({ down: false, x: 0, y: 0, moved: false });

  /* if the editable list changes, pick a fresh line for this visit */
  useEffect(() => {
    if (quoteSignature === quoteSignatureRef.current) return;
    quoteSignatureRef.current = quoteSignature;
    sessionQuote = null;
    setQuote(pickOpeningQuote(quotes));
  }, [quoteSignature, quotes]);

  /* ---- idle: advance by itself ---------------------------------------- */
  useEffect(() => {
    if (mode !== 'idle' || paused || scattering) return;
    const id = window.setInterval(() => setFront((value) => (value + 1) % total), IDLE_DELAY);
    return () => window.clearInterval(id);
  }, [mode, paused, scattering, total]);

  useEffect(() => () => { if (scatterTimer.current) window.clearTimeout(scatterTimer.current); }, []);

  /* ---- the scatter that becomes the strip ------------------------------ */
  const spread = useCallback((index: number) => {
    if (scatteringRef.current) return;
    scatteringRef.current = true;
    setScattering(true);
    setSliderStart(index);
    setFront(index);
    scatterTimer.current = window.setTimeout(() => {
      setMode('slider');
      setScattering(false);
      setArriving(true);
      scatteringRef.current = false;
      window.setTimeout(() => setArriving(false), 900);
    }, SCATTER_MS);
  }, []);

  const toIdle = () => {
    setMode('idle');
    setScattering(false);
    setArriving(false);
    setPaused(false);
  };

  /* ---- the endless strip ------------------------------------------------ */
  const normalize = useCallback(() => {
    const el = trackRef.current;
    const group = groupRef.current;
    if (!el || !group) return;
    if (el.scrollLeft < group * 0.5) el.scrollLeft += group;
    else if (el.scrollLeft > group * 1.5) el.scrollLeft -= group;
  }, []);

  useEffect(() => {
    if (mode !== 'slider') return;
    const el = trackRef.current;
    if (!el) return;

    const measure = () => {
      const cards = el.querySelectorAll<HTMLElement>('.sq-card');
      if (cards.length < total * 2) return;
      groupRef.current = cards[total].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
    };

    const frame = requestAnimationFrame(() => {
      measure();
      const cards = el.querySelectorAll<HTMLElement>('.sq-card');
      const target = cards[total + sliderStart];
      if (!target) return;
      const trackRect = el.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      el.scrollLeft = targetRect.left - trackRect.left - (el.clientWidth - targetRect.width) / 2;
      normalize();
    });

    const onResize = () => {
      measure();
      normalize();
    };

    el.addEventListener('scroll', normalize, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('scroll', normalize);
      window.removeEventListener('resize', onResize);
    };
  }, [mode, sliderStart, total, normalize]);

  /* the wheel moves the strip; it loops because normalize recentres it */
  useEffect(() => {
    if (mode !== 'slider') return;
    const el = trackRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      el.scrollLeft += event.deltaY;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [mode]);

  /* relative mouse drag, so a loop jump never fights the gesture */
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (!dragRef.current) return;
      const dx = event.clientX - lastXRef.current;
      lastXRef.current = event.clientX;
      movedRef.current += Math.abs(dx);
      const el = trackRef.current;
      if (el) el.scrollLeft -= dx;
      velocityRef.current = dx;
    };
    const onUp = () => {
      if (!dragRef.current) return;
      dragRef.current = false;
      const el = trackRef.current;
      el?.classList.remove('is-dragging');
      if (el && Math.abs(velocityRef.current) > 2) {
        el.scrollBy({ left: -velocityRef.current * 0.35, behavior: 'smooth' });
      }
      velocityRef.current = 0;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const stepBy = (direction: number) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>('.sq-card');
    const distance = card ? card.offsetWidth + 26 : 430;
    el.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  const open = (to: string) => {
    if (movedRef.current > 8) return; // a drag, not a tap
    navigate(to);
  };

  const clickIdle = (index: number) => {
    if (idlePointer.current.moved) {
      idlePointer.current.moved = false;
      return;
    }
    if (index === front) spread(index);
    else setFront(index);
  };

  const idleCardStyle = (index: number): React.CSSProperties => {
    let relative = (index - front + total) % total;
    if (relative > total / 2) relative -= total;
    const depth = Math.abs(relative);
    return {
      '--x': relative * 54,
      '--sc': Math.max(0.64, 1 - depth * 0.15),
      '--rot': `${relative * 3}deg`,
      '--op': Math.max(0.32, 1 - depth * 0.22),
      '--z': 10 - depth,
      '--sx': (index % 2 ? 1 : -1) * (150 + index * 34),
      '--sy': ((index % 3) - 1) * 90,
      '--sr': `${(index % 2 ? 1 : -1) * (8 + index * 3)}deg`,
    } as React.CSSProperties;
  };

  return (
    <section
      className={`home-slider home-slider-${mode}`}
      aria-label="Site sections"
      data-mode={mode}
      onDragStart={(event) => event.preventDefault()}
    >
      {mode === 'idle' ? (
        <>
          <div
            className={`idle-deck ${scattering ? 'is-scattering' : ''}`}
            role="group"
            aria-label="Idling ticket deck — it advances on its own"
            onPointerEnter={() => setPaused(true)}
            onPointerLeave={() => {
              setPaused(false);
              idlePointer.current.down = false;
            }}
            onPointerDown={(event) => {
              idlePointer.current = { down: true, x: event.clientX, y: event.clientY, moved: false };
            }}
            onPointerMove={(event) => {
              const pointer = idlePointer.current;
              if (!pointer.down || pointer.moved) return;
              const dx = event.clientX - pointer.x;
              const dy = event.clientY - pointer.y;
              if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) + 4) {
                pointer.moved = true;
                spread((front + (dx < 0 ? 1 : total - 1)) % total);
              }
            }}
            onPointerUp={() => { idlePointer.current.down = false; }}
            onPointerCancel={() => { idlePointer.current.down = false; }}
          >
            <span className="idle-floor" aria-hidden="true" />
            {PAVILIONS.map((pavilion, index) => {
              const current = isCurrentPath(pavilion.to, currentPath);
              const isFront = index === front;
              return (
                <button
                  key={pavilion.to}
                  type="button"
                  className={`sq-card ticket-card idle-card ${isFront ? 'is-front' : ''} ${current ? 'is-current' : ''}`}
                  style={idleCardStyle(index)}
                  onClick={() => clickIdle(index)}
                  aria-label={isFront ? `Spread the tickets — ${pavilion.label}` : `Bring ${pavilion.label} to the front`}
                >
                  <TicketBody pavilion={pavilion} index={index} enter={isFront ? 'click to spread ✦' : 'bring forward'} />
                </button>
              );
            })}
          </div>
          <div className="idle-foot">
            <div className="idle-dots" role="tablist" aria-label="Choose a ticket">
              {PAVILIONS.map((pavilion, index) => (
                <button
                  key={pavilion.to}
                  type="button"
                  role="tab"
                  aria-selected={index === front}
                  aria-label={`Bring ${pavilion.label} to the front`}
                  className={`carn-dot ${index === front ? 'is-on' : ''}`}
                  onClick={() => setFront(index)}
                />
              ))}
            </div>
            <p className="idle-hint">click the front ticket to scatter · drag to slide</p>
            {quote && <p className="idle-quote" key={quote}>“{quote}”</p>}
          </div>
        </>
      ) : (
        <>
          <div
            className={`sq-track ${arriving ? 'is-arriving' : ''}`}
            ref={trackRef}
            onPointerDown={(event) => {
              movedRef.current = 0;
              velocityRef.current = 0;
              if (event.pointerType !== 'mouse' || event.button !== 0) return;
              dragRef.current = true;
              lastXRef.current = event.clientX;
              event.currentTarget.classList.add('is-dragging');
            }}
          >
            {LOOP_TICKETS.map(({ pavilion, index, copy }) => {
              const current = isCurrentPath(pavilion.to, currentPath);
              return (
                <button
                  key={`${copy}-${pavilion.to}`}
                  type="button"
                  className={`sq-card ticket-card ${current ? 'is-current' : ''}`}
                  style={{ '--i': copy * total + index, '--arr': `${index % 2 ? 2.5 : -2.5}deg` } as React.CSSProperties}
                  onClick={() => open(pavilion.to)}
                  aria-current={current ? 'page' : undefined}
                  aria-label={current ? `${pavilion.label} — you are here` : `Open ${pavilion.label}`}
                >
                  <TicketBody pavilion={pavilion} index={index} enter={current ? 'you are here ✦' : 'open this page →'} />
                </button>
              );
            })}
          </div>

          <div className="sq-foot">
            <button type="button" className="sq-arrow" onClick={() => stepBy(-1)} aria-label="Previous tickets">←</button>
            <button type="button" className="sq-arrow" onClick={() => stepBy(1)} aria-label="Next tickets">→</button>
            <button type="button" className="sq-arrow sq-idle-btn" onClick={toIdle} title="Return to the idling deck" aria-label="Return to the idling deck">↻</button>
          </div>
          <p className="idle-hint">drag either way — click a ticket to open</p>
        </>
      )}
    </section>
  );
}
