import { useSyncExternalStore } from 'react';
import { Settings } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { Logo } from '../brand/Logo';
import { ReleasesLink } from './ReleasesLink';
import { SearchBox } from '../browse/SearchBox';

const subscribeScroll = (fn: () => void) => {
  window.addEventListener('scroll', fn, { passive: true });
  return () => window.removeEventListener('scroll', fn);
};
const useScrolled = () => useSyncExternalStore(subscribeScroll, () => window.scrollY > 40);

const LINKS = [['/', 'Home'], ['/browse', 'Browse'], ['/library', 'Library']];

export function Header() {
  const { pathname } = useLocation();
  const scrolled = useScrolled();
  // Over full-bleed artwork the bar is transparent and always uses light text.
  const overArt = !scrolled && (pathname === '/' || /^\/(movie|tv)\//.test(pathname));

  return (
    <header
      data-theme={overArt ? 'dark' : undefined}
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-200 ${overArt ? '' : 'border-b border-line bg-bg'}`}
    >
      <div className="gutter mx-auto flex h-18 max-w-[100rem] items-center gap-6 lg:gap-10">
        <Logo />
        <nav aria-label="Main" className="flex gap-1">
          {LINKS.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              viewTransition
              className={({ isActive }) =>
                `flex min-h-11 items-center px-3 font-semibold transition-colors ${isActive ? 'text-ink underline decoration-accent-text decoration-2 underline-offset-8' : overArt ? 'text-ink' : 'text-muted hover:text-ink'}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto w-full max-w-md"><SearchBox /></div>
        <div className="flex flex-none gap-2">
          {/* Artwork can be any colour, so over it each icon brings its own backing. */}
          <ReleasesLink className={overArt ? 'bg-bg/75 hover:bg-bg' : 'hover:bg-raised'} />
          <NavLink to="/settings" viewTransition aria-label="Settings" className={`icon-btn ${overArt ? 'bg-bg/75 hover:bg-bg' : 'hover:bg-raised'}`}>
            <Settings size={22} aria-hidden />
          </NavLink>
        </div>
      </div>
    </header>
  );
}
