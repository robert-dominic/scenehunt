import { Bookmark, Clapperboard, House, Search, Settings } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const TABS = [
  { to: '/', label: 'Home', Icon: House },
  { to: '/browse', label: 'Browse', Icon: Clapperboard },
  { to: '/search', label: 'Search', Icon: Search },
  { to: '/library', label: 'Library', Icon: Bookmark },
  { to: '/settings', label: 'Settings', Icon: Settings },
];

export const BottomNav = () => (
  <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)]">
    <ul className="mx-auto flex max-w-lg">
      {TABS.map(({ to, label, Icon }) => (
        <li key={to} className="flex-1">
          <NavLink
            to={to}
            end={to === '/'}
            viewTransition
            className={({ isActive }) =>
              `flex h-16 flex-col items-center justify-center gap-1 text-sm font-semibold active:scale-95 ${isActive ? 'text-accent-text' : 'text-muted'}`
            }
          >
            <Icon size={23} aria-hidden />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  </nav>
);
