import { Bell } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { plural } from '../../lib/format';
import { useUnseenReleases } from '../../store/releases';

export function ReleasesLink({ className = '' }: { className?: string }) {
  const count = useUnseenReleases().length;
  return (
    <NavLink
      to="/new"
      viewTransition
      aria-label={count ? `New releases, ${plural(count, 'new title')}` : 'New releases'}
      className={`icon-btn relative ${className}`}
    >
      <Bell size={22} aria-hidden />
      {count > 0 && (
        <span aria-hidden className="absolute top-1 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#c8281f] px-1 text-sm leading-none font-bold text-white">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </NavLink>
  );
}
