import { useEffect, useRef, useState } from 'react';
import { Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router-dom';
import { useIsDesktop } from '../../hooks/useMediaQuery';
import { BottomNav } from './BottomNav';
import { Header } from './Header';
import { Notices } from './Notices';

/** Moves focus and tells screen readers about each new screen. */
function useRouteAnnouncer(pathname: string) {
  const main = useRef<HTMLElement>(null);
  const [message, setMessage] = useState('');
  const previous = useRef(pathname);

  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    main.current?.focus({ preventScroll: true });
    const timer = setTimeout(() => setMessage(document.title), 150);
    return () => clearTimeout(timer);
  }, [pathname]);

  return { main, message };
}

export function AppShell() {
  const { pathname } = useLocation();
  const navigation = useNavigation();
  const desktop = useIsDesktop();
  const { main, message } = useRouteAnnouncer(pathname);

  return (
    <>
      <a
        href="#main"
        onClick={(e) => { e.preventDefault(); main.current?.focus(); }}
        className="btn btn-primary fixed top-2 left-2 z-60 -translate-y-20 focus:translate-y-0"
      >
        Skip to content
      </a>
      {navigation.state === 'loading' && (
        <div className="fixed inset-x-0 top-0 z-60 h-0.5 animate-pulse bg-accent-text" aria-hidden />
      )}
      {desktop && <Header />}
      <main ref={main} id="main" tabIndex={-1} className="min-h-dvh pb-32 md:pb-20">
        <Outlet />
      </main>
      {!desktop && <BottomNav />}
      <Notices />
      <p role="status" className="sr-only">{message}</p>
      <ScrollRestoration />
    </>
  );
}
