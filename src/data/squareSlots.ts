// Homepage square photos.
//
// Each of the five square tiles has its own photo slot, so the images can be
// changed independently from the CARNIVAL MENU → "Square photos" editor.
// Until a slot is replaced, a local aesthetic photo is used as the fallback
// (the same upload storage as every other photo on the site: Supabase when
// configured, IndexedDB otherwise).

const BASE = import.meta.env.BASE_URL;

export type SquareSlot = {
  slot: string;
  fallback: string;
};

export const SQUARE_SLOTS: SquareSlot[] = [
  { slot: 'square-01', fallback: `${BASE}photos/straw-photo-top.jpg` },
  { slot: 'square-02', fallback: `${BASE}photos/straw-photo-mid.jpg` },
  { slot: 'square-03', fallback: `${BASE}photos/straw-photo-tall.jpg` },
  { slot: 'square-04', fallback: `${BASE}photos/straw-photo-lowleft.jpg` },
  { slot: 'square-05', fallback: `${BASE}photos/straw-photo-lowright.jpg` },
];
