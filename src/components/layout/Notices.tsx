import type { ReactNode } from 'react';
import { WifiOff } from 'lucide-react';
import { useOnline } from '../../store/connectivity';
import { useStore } from '../../store/createStore';
import { useRecentViews } from '../../store/history';
import {
  applyUpdate, dismissInstallBanner, dismissUpdate, promptInstall, useInstall, useUpdateReady,
} from '../../store/pwa';
import { dismissToast, toastStore } from '../../store/toast';

const Notice = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`notice pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-lg border border-line bg-surface py-2 pr-2 pl-4 shadow-lg shadow-black/25 ${className}`}>
    {children}
  </div>
);

/** Everything that floats above the page: offline state, prompts and toasts. */
export function Notices() {
  const online = useOnline();
  const updateReady = useUpdateReady();
  const { canInstall, installed, dismissed } = useInstall();
  const viewed = useRecentViews().length;
  const toast = useStore(toastStore);
  // Ask only once someone has shown interest, and never on top of an update.
  const offerInstall = canInstall && !installed && !dismissed && !updateReady && viewed >= 3;

  return (
    <div className="gutter pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 md:bottom-6 md:items-end">
      {offerInstall && (
        <Notice>
          <p className="flex-1 text-base">Install SceneHunt for quick, offline access to your library.</p>
          <button className="btn btn-quiet" onClick={dismissInstallBanner}>Not now</button>
          <button className="btn btn-primary" onClick={() => void promptInstall()}>Install</button>
        </Notice>
      )}
      <div role="status" className="contents">
        {updateReady && (
          <Notice>
            <p className="flex-1 text-base">A new version is ready.</p>
            <button className="btn btn-quiet" onClick={dismissUpdate}>Later</button>
            <button className="btn btn-primary" onClick={applyUpdate}>Update</button>
          </Notice>
        )}
        {!online && (
          <Notice className="min-h-11">
            <WifiOff size={18} aria-hidden className="flex-none text-star" />
            <p className="text-base">Offline. Your library still works.</p>
          </Notice>
        )}
        {toast && (
          <Notice key={toast.id} className="min-h-12">
            <p className={`flex-1 text-base font-medium ${toast.tone === 'error' ? 'text-danger' : ''}`}>{toast.message}</p>
            {toast.action && (
              <button
                className="min-h-11 px-3 font-bold text-accent-text"
                onClick={() => { dismissToast(); toast.action?.run(); }}
              >
                {toast.action.label}
              </button>
            )}
          </Notice>
        )}
      </div>
    </div>
  );
}
