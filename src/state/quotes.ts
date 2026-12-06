// Editable homepage quotes.
//
// The homepage picks one of these at random on every open/refresh. The
// settings overlay edits this list; changes are stored in localStorage for
// this browser (the same fallback the artwork titles use when no shared
// table exists).

import { useEffect, useMemo, useState } from 'react';

export const DEFAULT_QUOTES = [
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

const STORAGE_KEY = 'case-file:quotes';

let stored: string[] | null = loadLocal();
let version = 0;
const listeners = new Set<() => void>();

function loadLocal(): string[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    const clean = parsed
      .filter((value): value is string => typeof value === 'string')
      .map((value) => value.trim())
      .filter(Boolean);
    return clean.length ? clean : null;
  } catch {
    return null;
  }
}

function notify() {
  version += 1;
  listeners.forEach((listener) => listener());
}

function persistLocal(next: string[] | null) {
  try {
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage full / private mode — the in-memory list still works */
  }
}

/** The current quote list (custom if saved, otherwise the defaults). */
export function getQuotes(): string[] {
  return (stored ?? DEFAULT_QUOTES).slice();
}

/** Replaces the whole quote list; empty entries are dropped. */
export function saveQuotes(next: string[]): void {
  const clean = next.map((quote) => quote.trim()).filter(Boolean);
  if (!clean.length) return;
  stored = clean;
  persistLocal(clean);
  notify();
}

/** Removes the saved list so the built-in defaults come back. */
export function resetQuotes(): void {
  stored = null;
  persistLocal(null);
  notify();
}

export function subscribeQuotes(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useQuotes(): string[] {
  const [current, setCurrent] = useState(version);
  useEffect(() => subscribeQuotes(() => setCurrent(version)), []);
  return useMemo(() => getQuotes(), [current]);
}
