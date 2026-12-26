import { useId, useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from '../../hooks/useMediaQuery';

interface RailProps {
  heading: string;
  /** Optional link to the full list. */
  more?: string;
  children: ReactNode;
}

export function Rail({ heading, more, children }: RailProps) {
  const track = useRef<HTMLUListElement>(null);
  const headingId = useId();
  const reduced = useReducedMotion();
  const scroll = (direction: 1 | -1) =>
    track.current?.scrollBy({
      left: direction * track.current.clientWidth * 0.8,
      behavior: reduced ? 'auto' : 'smooth',
    });

  return (
    <section aria-labelledby={headingId} className="mt-10 md:mt-14">
      <div className="gutter mb-2 flex min-h-11 items-center gap-4">
        <h2 id={headingId} className="heading">{heading}</h2>
        {more && (
          <Link to={more} viewTransition aria-label={`See all: ${heading}`} className="flex min-h-11 items-center font-semibold text-accent-text hover:underline">
            See all
          </Link>
        )}
        <div className="ml-auto hidden gap-1 md:flex">
          <button className="icon-btn hover:bg-raised" onClick={() => scroll(-1)} aria-label={`Scroll ${heading} back`}><ChevronLeft /></button>
          <button className="icon-btn hover:bg-raised" onClick={() => scroll(1)} aria-label={`Scroll ${heading} forward`}><ChevronRight /></button>
        </div>
      </div>
      <ul ref={track} className="rail gutter">{children}</ul>
    </section>
  );
}
