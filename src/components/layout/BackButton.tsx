import { ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

export function BackButton() {
  const navigate = useNavigate();
  const { key } = useLocation();
  // "default" marks the first entry of the session: there is nothing to go back to.
  const back = () => (key === 'default' ? navigate('/', { viewTransition: true }) : navigate(-1));
  return (
    <button
      onClick={back}
      aria-label="Back"
      data-theme="dark"
      className="icon-btn absolute top-[calc(env(safe-area-inset-top)+0.5rem)] left-[max(0.75rem,env(safe-area-inset-left))] z-20 bg-bg/80 md:hidden"
    >
      <ArrowLeft />
    </button>
  );
}
