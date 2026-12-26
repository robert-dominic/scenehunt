import { backdropSrcSet, hideBroken, imageUrl } from '../../lib/images';

/** Full-bleed artwork, shaded so the header and the text at the lower left stay readable. */
export const Backdrop = ({ path, eager }: { path: string; eager?: boolean }) => (
  <img
    src={imageUrl(path, 'w1280')}
    srcSet={backdropSrcSet(path)}
    sizes="100vw"
    alt=""
    fetchPriority={eager ? 'high' : 'auto'}
    crossOrigin="anonymous" onError={hideBroken}
    className="absolute inset-0 size-full object-cover object-[50%_20%]"
  />
);

export const BackdropShade = () => (
  <div
    aria-hidden
    className="absolute inset-0 bg-[linear-gradient(to_bottom,color-mix(in_srgb,var(--bg)_82%,transparent),transparent_9rem),linear-gradient(to_top,var(--bg)_2%,color-mix(in_srgb,var(--bg)_72%,transparent)_34%,transparent_72%),linear-gradient(to_right,color-mix(in_srgb,var(--bg)_70%,transparent),transparent_62%)]"
  />
);
