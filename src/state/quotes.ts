// Editable homepage quotes.
//
// The homepage picks one of these at random on every open/refresh. The
// settings overlay edits this list.
//
//   • Supabase configured + the `quotes` table exists → the list is shared
//     with every visitor through the database.
//   • Table missing or offline → the same edits are kept in localStorage,
//     so the editor still works before the one-time SQL is applied.

import { useEffect, useMemo, useState } from 'react';
import { hasSupabase, supabase } from '../lib/supabase';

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
let remoteMode = false;
let version = 0;
const listeners = new Set<() => void>();

function cleanList(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  return values
    .filter((value): value is string => typeof value === 'string')
    .map((value) => value.trim())
    .filter(Boolean);
}

function loadLocal(): string[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    const clean = cleanList(parsed);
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

async function loadRemoteQuotes(): Promise<void> {
  const client = supabase;
  if (!client || !hasSupabase) return;
  try {
    const { data, error } = await client
      .from('quotes')
      .select('body')
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true });
    if (error) throw error;
    remoteMode = true;
    const rows = (data ?? []) as { body: string }[];
    const next = cleanList(rows.map((row) => row.body));
    if (next.length) {
      stored = next;
      persistLocal(next);
    }
    notify();
  } catch (error) {
    remoteMode = false;
    console.warn(
      '[case-file] quotes remote load:',
      error instanceof Error ? error.message : error,
    );
    notify();
  }
}

async function persistRemote(next: string[]): Promise<void> {
  const client = supabase;
  if (!client || !hasSupabase) return;
  try {
    const { error: clearError } = await client.from('quotes').delete().gte('id', 0);
    if (clearError) throw clearError;
    const { error: insertError } = await client
      .from('quotes')
      .insert(next.map((body, sortOrder) => ({ body, sort_order: sortOrder })));
    if (insertError) throw insertError;
    remoteMode = true;
    notify();
  } catch (error) {
    remoteMode = false;
    notify();
    console.warn(
      '[case-file] quotes remote save:',
      error instanceof Error ? error.message : error,
    );
  }
}

if (hasSupabase && supabase) {
  void loadRemoteQuotes();
}

/** The current quote list (custom if saved, otherwise the defaults). */
export function getQuotes(): string[] {
  return (stored ?? DEFAULT_QUOTES).slice();
}

/** Replaces the whole quote list; empty entries are dropped. */
export function saveQuotes(next: string[]): void {
  const clean = cleanList(next);
  if (!clean.length) return;
  stored = clean;
  persistLocal(clean);
  notify();
  void persistRemote(clean);
}

/** Removes the saved list so the built-in defaults come back. */
export function resetQuotes(): void {
  stored = null;
  persistLocal(null);
  notify();
  void persistRemote(DEFAULT_QUOTES);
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

/** 'site' once the quotes table answers; 'browser' for the local fallback. */
export function useQuoteStorageMode(): 'site' | 'browser' {
  const [, setCurrent] = useState(version);
  useEffect(() => subscribeQuotes(() => setCurrent(version)), []);
  return remoteMode ? 'site' : 'browser';
}
