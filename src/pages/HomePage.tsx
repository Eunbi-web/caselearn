// HOME — an idling deck of photo squares. It advances on its own: the front
// square slides back and the next one comes forward. Click the front square
// (or drag the deck) and the tiles scatter outward, reforming as the
// free-sliding row you can drag, scroll and browse.

import { PavilionSlider } from '../components/PavilionSlider';
import { ScatteredEyes } from '../components/ScatteredEyes';

const BASE = import.meta.env.BASE_URL;

export function HomePage({ navigate }: { navigate: (to: string) => void }) {
  return (
    <div className="home-page">
      <h1 className="sr-only">E-portfolio</h1>

      <PavilionSlider currentPath="/" navigate={navigate} />

      {/* the closing anime wave, kept exactly as she posted it */}
      <div className="home-theend">
        <img
          src={`${BASE}photos/straw-the-end.gif`}
          alt="An animated character waving good-bye with a sign that reads “The end”"
          loading="lazy"
          draggable={false}
        />
      </div>

      {/* the wandering eyes — the fairground keeps its watchers */}
      <ScatteredEyes
        spots={[
          { top: '4%', left: '2.5%', size: 'clamp(84px, 9vw, 150px)', rotate: -16, drift: 0, eager: true },
          { top: '22%', right: '1.5%', size: 'clamp(96px, 10.5vw, 170px)', rotate: 18, flip: true, drift: 1.2 },
          { top: '46%', left: '0.5%', size: 'clamp(54px, 5.5vw, 92px)', rotate: -30, drift: 2.4 },
          { top: '68%', right: '0.5%', size: 'clamp(120px, 13vw, 205px)', rotate: 12, flip: true, spin: true, drift: 0.8 },
          { top: '92%', left: '4%', size: 'clamp(64px, 7vw, 110px)', rotate: 38, drift: 3 },
        ]}
      />
    </div>
  );
}
