import { LogoMark } from '../brand/LogoMark';

export const BootScreen = () => (
  <div className="grid min-h-dvh place-items-center bg-bg" role="status" aria-label="Loading SceneHunt">
    <LogoMark size={64} />
  </div>
);
