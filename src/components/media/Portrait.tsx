import { useState } from 'react';
import { imageUrl, type ImageSize } from '../../lib/images';

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('');

export function Portrait({ path, name, size = 'w185' }: { path: string | null; name: string; size?: ImageSize }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="grid aspect-4/5 w-full place-items-center overflow-hidden rounded-lg bg-raised">
      {path && !failed ? (
        <img
          src={imageUrl(path, size)}
          alt=""
          loading="lazy"
          crossOrigin="anonymous"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden className="font-display text-4xl font-bold text-muted">{initials(name)}</span>
      )}
    </div>
  );
}
