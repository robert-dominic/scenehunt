import { Link } from 'react-router-dom';
import { LogoMark } from './LogoMark';

export const Logo = () => (
  <Link to="/" viewTransition className="flex min-h-11 items-center gap-2.5 font-display text-3xl font-extrabold" aria-label="SceneHunt home">
    <LogoMark size={28} />
    <span>Scene<span className="text-accent-text">Hunt</span></span>
  </Link>
);
