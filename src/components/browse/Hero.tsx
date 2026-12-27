import { useEffect, useState } from 'react';
import { Bookmark, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Title } from '../../types/tmdb';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import { yearOf } from '../../lib/format';
import { genreName } from '../../lib/genres';
import { hideBroken, imageUrl } from '../../lib/images';
import { keyOf } from '../../lib/library';
import { toggleShelf, useLibrary } from '../../store/library';
import { updateSettings, useSettings } from '../../store/settings';
import { Backdrop, BackdropShade } from '../media/Backdrop';
import { MarqueeTitle } from '../title/MarqueeTitle';
import { Logo } from '../brand/Logo';
import { useFestive } from '../../hooks/useFestive';
import { ReleasesLink } from '../layout/ReleasesLink';
import { Snow } from '../brand/Snow';
import { pathOf } from '../../lib/paths';

const INTERVAL = 8000;
const FRAME = 'relative flex h-[min(44rem,82svh)] min-h-128 flex-col justify-end overflow-hidden bg-bg md:h-[min(54rem,86svh)]';

const MobileLogo = () => (
  <div className="gutter absolute inset-x-0 top-[env(safe-area-inset-top)] z-10 flex items-center justify-between py-2 md:hidden">
    <Logo />
    <ReleasesLink className="bg-bg/75" />
  </div>
);

export function Hero({ titles }: { titles: Title[] }) {
  const [index, setIndex] = useState(0);
  const [seen, setSeen] = useState(0);
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const { rotateSpotlight } = useSettings();
  const library = useLibrary();
  const festive = useFestive();
  const playing = rotateSpotlight && !reduced;

  const show = (i: number) => {
    setIndex(i);
    setSeen((s) => Math.max(s, i));
  };

  useEffect(() => {
    if (!playing || held) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const next = (index + 1) % titles.length;
      setIndex(next);
      setSeen((s) => Math.max(s, next));
    }, INTERVAL);
    return () => clearInterval(timer);
  }, [playing, held, index, titles.length]);

  const title = titles[index];
  if (!title) return null;
  const saved = Boolean(library[keyOf(title)]?.watchlist);

  return (
    <section
      data-theme="dark"
      aria-roledescription="carousel"
      aria-label="Trending spotlight"
      className={FRAME}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHeld(true); }}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <MobileLogo />
      {titles.map((t, i) =>
        // Each backdrop downloads one slide before it is needed.
        t.backdrop && i <= seen + 1 ? (
          <div
            key={keyOf(t)}
            className={`absolute inset-0 transition-opacity duration-700 ${i === index ? '' : 'opacity-0'}`}
          >
            <Backdrop path={t.backdrop} eager={i === 0} />
          </div>
        ) : null,
      )}
      <BackdropShade />
      {festive && <Snow />}

      <div className="gutter relative mx-auto w-full max-w-[100rem] pb-6 md:pb-12">
        <div key={keyOf(title)} role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${titles.length}`} className="rise max-w-3xl">
          <MarqueeTitle as="h2" title={title.title} className="line-clamp-3 text-[calc(clamp(3.5rem,min(9vw,15svh),7.5rem)*var(--fit))]" />
          <p className="mt-3 font-medium">
            {[title.type === 'movie' ? 'Movie' : 'TV', yearOf(title.date), ...title.genres.slice(0, 2).map(genreName)].filter(Boolean).join(', ')}
          </p>
          <p className="mt-2 line-clamp-2 max-w-xl md:line-clamp-3">{title.overview}</p>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link to={pathOf(title)} state={{ title }} viewTransition className="btn btn-primary">See details</Link>
          <button className="btn btn-quiet" aria-pressed={saved} onClick={() => toggleShelf(title, 'watchlist')}>
            <Bookmark size={19} aria-hidden className={saved ? 'fill-current' : ''} />
            {saved ? 'On watchlist' : 'Watchlist'}
          </button>
        </div>
        <div className="mt-6 flex items-center gap-2 md:mt-8">
          {titles.map((t, i) => (
            <button
              key={keyOf(t)}
              onClick={() => show(i)}
              aria-label={`Show ${t.title}`}
              aria-current={i === index}
              className={`aspect-video w-12 overflow-hidden rounded transition-opacity sm:w-20 ${i === index ? 'outline-2 outline-offset-2 outline-ink' : 'opacity-55 hover:opacity-100'}`}
            >
              {t.backdrop && <img src={imageUrl(t.backdrop, 'w300')} alt="" crossOrigin="anonymous" onError={hideBroken} className="size-full object-cover" />}
            </button>
          ))}
          {!reduced && (
            <button
              className="icon-btn"
              onClick={() => updateSettings({ rotateSpotlight: !rotateSpotlight })}
              aria-label={rotateSpotlight ? 'Pause spotlight' : 'Play spotlight'}
            >
              {rotateSpotlight ? <Pause size={20} /> : <Play size={20} />}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export const HeroSkeleton = () => (
  <div data-theme="dark" className={FRAME} aria-hidden>
    <MobileLogo />
    <div className="gutter mx-auto w-full max-w-[100rem] pb-6 md:pb-12">
      <div className="skeleton h-[clamp(3rem,8vw,6.5rem)] w-4/5 max-w-2xl" />
      <div className="skeleton mt-4 h-5 w-48" />
      <div className="skeleton mt-3 h-12 max-w-xl" />
      <div className="mt-5 flex gap-3"><div className="skeleton h-11 w-32" /><div className="skeleton h-11 w-32" /></div>
      <div className="mt-6 flex h-11 items-center gap-2 md:mt-8">
        {Array.from({ length: 5 }, (_, i) => <div key={i} className="skeleton aspect-video w-12 sm:w-20" />)}
      </div>
    </div>
  </div>
);
