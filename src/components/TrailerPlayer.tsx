import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';

const SLOW_AFTER = 8000;

/** YouTube embed that shows progress until the player has really arrived. */
export function TrailerPlayer({ videoKey, name }: { videoKey: string; name: string }) {
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const id = encodeURIComponent(videoKey);

  useEffect(() => {
    if (loaded) return;
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER);
    return () => clearTimeout(timer);
  }, [loaded]);

  return (
    <div className="relative aspect-video w-full bg-black text-white">
      <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
        {!loaded && (
          <>
            <LoaderCircle size={40} aria-hidden className="spinner" />
            <p className="font-medium">{slow ? 'Still loading. Your connection looks slow.' : 'Loading trailer'}</p>
            {slow && (
              <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">
                Open on YouTube instead
              </a>
            )}
          </>
        )}
      </div>
      <iframe
        className={`absolute inset-0 size-full transition-opacity duration-300 ${loaded ? '' : 'pointer-events-none opacity-0'}`}
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
        title={name}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
}
