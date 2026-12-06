// The homepage menu in two states.
//
// idle   — one square faces you while the others fan back. It advances by
//          itself every few seconds: the front square slides back and the
//          next one comes forward. Clicking the front square (or dragging
//          the deck) scatters the tiles outward.
// slider — the scattered tiles reform as a free-sliding row: drag, swipe,
//          scroll or use the arrows. Clicking a tile opens its page. The ↻
//          control brings the idling deck back.

import { useCallback, useEffect, useRef, useState } from 'react';
import { PAVILIONS, isCurrentPath } from './CarnivalCarousel';
import { Photo } from './Photo';
import { SQUARE_SLOTS } from '../data/squareSlots';

const QUOTES = [
  'The carnival never closes. It only waits.',
  'Every light here was borrowed from someone.',
  'You came back. They always come back.',
  'The ferris wheel turns even when no one is riding.',
  'Don’t follow the music past the tents.',
  'The last ticket is always printed with your name.',
  'Something in the mirror tent knows your face.',
  'The clowns stopped laughing hours ago.',
  'Keep your eyes open. Both of them.',
  'Midnight is only the beginning of the show.',
  'The carousel remembers everyone who steps on.',
  'Smile. The audience is closer than you think.',
  'There is no exit sign. There never was.',
  'The fog came in with the tickets.',
];

// chosen once per page load, so it is random on open/refresh but stays put
// while you browse the site
const OPENING_QUOTE = QUOTES[Math.floor(Math.random() * QUOTES.length)];

type Mode = 'idle' | 'slider';

const IDLE_DELAY = 3600;
const SCATTER_MS = 640;

export function PavilionSlider({ currentPath, navigate }: { currentPath: string; navigate: (to: string) => void }) {
  const total = PAVILIONS.length;
  const [mode, setMode] = useState<Mode>('idle');
  const [front, setFront] = useState(0);
  const [paused, setPaused] = useState(false);
  const [scattering, setScattering] = useState(false);
  const [sliderStart, setSliderStart] = useState(0);
  const [arriving, setArriving] = useState(false);
  const scatterTimer = useRef<number | null>(null);
  const scatteringRef = useRef(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef(false);
  const startXRef = useRef(0);
  const startScrollRef = useRef(0);
  const movedRef = useRef(0);
  const velocityRef = useRef(0);
  const idlePointer = useRef({ down: false, x: 0, y: 0, moved: false });

  const [progress, setProgress] = useState(0);
  const [edges, setEdges] = useState({ prev: false, next: true });

  /* ---- idle: advance by itself ---------------------------------------- */
  useEffect(() => {
    if (mode !== 'idle' || paused || scattering) return;
    const id = window.setInterval(() => setFront((value) => (value + 1) % total), IDLE_DELAY);
    return () => window.clearInterval(id);
  }, [mode, paused, scattering, total]);

  useEffect(() => () => { if (scatterTimer.current) window.clearTimeout(scatterTimer.current); }, []);

  /* ---- the scatter that becomes the row -------------------------------- */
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

  /* ---- slider position + controls -------------------------------------- */
  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setProgress(max > 0 ? el.scrollLeft / max : 0);
    setEdges({ prev: el.scrollLeft > 4, next: el.scrollLeft < max - 4 });
  }, []);

  useEffect(() => {
    if (mode !== 'slider') return;
    const el = trackRef.current;
    if (!el) return;
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [mode, update]);

  /* centre the square that was at the front of the deck */
  useEffect(() => {
    if (mode !== 'slider') return;
    const id = requestAnimationFrame(() => {
      const el = trackRef.current;
      if (!el) return;
      const card = el.querySelectorAll<HTMLElement>('.sq-card')[sliderStart];
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const trackRect = el.getBoundingClientRect();
      el.scrollLeft += rect.left - trackRect.left - (el.clientWidth - rect.width) / 2;
      update();
    });
    return () => cancelAnimationFrame(id);
  }, [mode, sliderStart, update]);

  /* the wheel moves the row sideways while it still has somewhere to go,
     then hands scrolling back to the page */
  useEffect(() => {
    if (mode !== 'slider') return;
    const el = trackRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const max = el.scrollWidth - el.clientWidth;
      const canGo = event.deltaY > 0 ? el.scrollLeft < max - 1 : el.scrollLeft > 1;
      if (!canGo) return;
      event.preventDefault();
      el.scrollLeft += event.deltaY;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [mode]);

  /* mouse drag — touch uses the browser's own horizontal scrolling */
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (!dragRef.current) return;
      const dx = event.clientX - startXRef.current;
      if (Math.abs(dx) > 4) movedRef.current = Math.max(movedRef.current, Math.abs(dx));
      const el = trackRef.current;
      if (el) el.scrollLeft = startScrollRef.current - dx;
      velocityRef.current = event.clientX - startXRef.current;
    };
    const onUp = () => {
      if (!dragRef.current) return;
      dragRef.current = false;
      const el = trackRef.current;
      el?.classList.remove('is-dragging');
      // keep the row gliding after a quick flick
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
    const distance = card ? card.offsetWidth + 24 : 340;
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
      '--x': relative * 62,
      '--sc': Math.max(0.62, 1 - depth * 0.16),
      '--rot': `${relative * 4}deg`,
      '--op': Math.max(0.32, 1 - depth * 0.24),
      '--z': 10 - depth,
      '--sx': (index % 2 ? 1 : -1) * (130 + index * 34),
      '--sy': ((index % 3) - 1) * 96,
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
            aria-label="Idling square menu — it advances on its own"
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
                  className={`sq-card idle-card ${isFront ? 'is-front' : ''} ${current ? 'is-current' : ''}`}
                  style={idleCardStyle(index)}
                  onClick={() => clickIdle(index)}
                  aria-label={isFront ? `Spread the squares — ${pavilion.label}` : `Bring ${pavilion.label} to the front`}
                >
                  <Photo
                    name={SQUARE_SLOTS[index].slot}
                    fallback={SQUARE_SLOTS[index].fallback}
                    icon="camera"
                    label={`${pavilion.label} square photo`}
                    className="sq-photo"
                    eager
                  />
                  <span className="sq-shade" aria-hidden="true" />
                  <span className="sq-sheen" aria-hidden="true" />
                  <span className="sq-icon" aria-hidden="true">{pavilion.icon}</span>
                  <span className="sq-kicker">{pavilion.kicker}</span>
                  <span className="sq-title">{pavilion.label}</span>
                  <span className="sq-enter">{isFront ? 'click to spread ✦' : 'bring forward'}</span>
                </button>
              );
            })}
          </div>
          <div className="idle-foot">
            <div className="idle-dots" role="tablist" aria-label="Choose a square">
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
            <p className="idle-hint">click the front square to scatter · drag to slide</p>
            <p className="idle-quote">“{OPENING_QUOTE}”</p>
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
              startXRef.current = event.clientX;
              startScrollRef.current = event.currentTarget.scrollLeft;
              event.currentTarget.classList.add('is-dragging');
            }}
          >
            {PAVILIONS.map((pavilion, index) => {
              const current = isCurrentPath(pavilion.to, currentPath);
              return (
                <button
                  key={pavilion.to}
                  type="button"
                  className={`sq-card ${current ? 'is-current' : ''}`}
                  style={{ '--i': index, '--arr': `${index % 2 ? 3 : -3}deg` } as React.CSSProperties}
                  onClick={() => open(pavilion.to)}
                  aria-current={current ? 'page' : undefined}
                  aria-label={current ? `${pavilion.label} — you are here` : `Open ${pavilion.label}`}
                >
                  <Photo
                    name={SQUARE_SLOTS[index].slot}
                    fallback={SQUARE_SLOTS[index].fallback}
                    icon="camera"
                    label={`${pavilion.label} square photo`}
                    className="sq-photo"
                    eager
                  />
                  <span className="sq-shade" aria-hidden="true" />
                  <span className="sq-sheen" aria-hidden="true" />
                  <span className="sq-icon" aria-hidden="true">{pavilion.icon}</span>
                  <span className="sq-kicker">{pavilion.kicker}</span>
                  <span className="sq-title">{pavilion.label}</span>
                  <span className="sq-enter">{current ? 'you are here ✦' : 'open this page →'}</span>
                </button>
              );
            })}
          </div>

          <div className="sq-foot">
            <button type="button" className="sq-arrow" onClick={() => stepBy(-1)} disabled={!edges.prev} aria-label="Previous squares">←</button>
            <span className="sq-progress" aria-hidden="true">
              <span style={{ width: `${Math.max(6, Math.round(progress * 100))}%` }} />
            </span>
            <button type="button" className="sq-arrow" onClick={() => stepBy(1)} disabled={!edges.next} aria-label="Next squares">→</button>
            <button type="button" className="sq-arrow sq-idle-btn" onClick={toIdle} title="Return to the idling deck" aria-label="Return to the idling deck">↻</button>
          </div>
          <p className="idle-hint">drag · scroll · arrow keys — click a square to open</p>
        </>
      )}
    </section>
  );
}
