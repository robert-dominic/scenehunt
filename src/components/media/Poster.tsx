import { useState } from 'react';
import { imageUrl, posterSrcSet } from '../../lib/images';

interface PosterProps {
  path: string | null;
  title: string;
  /** The `sizes` hint: how wide this poster is drawn. */
  sizes: string;
  eager?: boolean;
}

/** A 2:3 poster that reserves its space, blurs up from a thumbnail, then sharpens. */
export function Poster({ path, title, sizes, eager }: PosterProps) {
  const [state, setState] = useState<'loading' | 'loaded' | 'failed'>('loading');

  if (!path || state === 'failed') {
    return (
      <div className="grid aspect-2/3 w-full place-items-center rounded-lg bg-raised p-3 text-center">
        <span className="line-clamp-4 font-display text-2xl leading-none font-bold text-muted">{title}</span>
      </div>
    );
  }

  const loading = eager ? 'eager' : 'lazy';
  return (
    <div className="relative aspect-2/3 w-full overflow-hidden rounded-lg bg-raised">
      {state === 'loading' && (
        <img
          src={imageUrl(path, 'w92')}
          alt=""
          loading={loading}
          crossOrigin="anonymous"
          className="absolute inset-0 size-full scale-110 object-cover blur-md"
        />
      )}
      <img
        // Already-cached images can finish before React attaches onLoad.
        ref={(img) => { if (img?.complete && img.naturalWidth && state === 'loading') setState('loaded'); }}
        src={imageUrl(path, 'w342')}
        srcSet={posterSrcSet(path)}
        sizes={sizes}
        alt=""
        loading={loading}
        decoding="async"
        crossOrigin="anonymous"
        onLoad={() => setState('loaded')}
        onError={() => setState('failed')}
        className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${state === 'loaded' ? '' : 'opacity-0'}`}
      />
    </div>
  );
}
