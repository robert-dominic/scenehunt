import { useState } from 'react';
import { Check, Download } from 'lucide-react';
import { isIos, promptInstall, useInstall } from '../../store/pwa';
import { Modal } from '../ui/Modal';

const agent = navigator.userAgent;

function installSteps(): string[] {
  if (isIos) return ['Open SceneHunt in Safari.', 'Tap the Share button.', 'Choose Add to Home Screen, then tap Add.'];
  if (/Android/.test(agent)) return ['Open the browser menu.', 'Tap Install app or Add to Home screen.', 'Confirm, and SceneHunt appears with your other apps.'];
  if (/Firefox/.test(agent)) return ['Firefox on a computer may not install web apps.', 'Open SceneHunt in Chrome or Edge.', 'Come back to this page and press Install app.'];
  if (/Macintosh/.test(agent) && !/Chrome/.test(agent)) return ['Open the File menu in Safari.', 'Choose Add to Dock.', 'Press Add.'];
  return [
    'Look for the install icon at the right of the address bar and click it.',
    'No icon? Open the browser menu and find Install SceneHunt. In Chrome it is under Cast, save and share.',
    'If you see Open in SceneHunt instead, it is already installed.',
  ];
}

/** Always offers a way to install, even where the browser gives no prompt. */
export function InstallCard() {
  const { canInstall, installed } = useInstall();
  const [helping, setHelping] = useState(false);

  return (
    <section aria-labelledby="install-heading" className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-xl bg-surface p-5">
      <img src="/icons/icon-192.png" alt="" width={56} height={56} />
      <div className="min-w-48 flex-1">
        <h2 id="install-heading" className="heading">{installed ? 'SceneHunt is installed' : 'Get the app'}</h2>
        <p className="mt-1 text-muted">
          {installed ? 'You are using it as an app on this device.' : 'Opens in its own window and keeps your library offline.'}
        </p>
      </div>
      {installed ? (
        <Check aria-hidden className="text-accent-text" />
      ) : (
        <button className="btn btn-primary max-sm:w-full" onClick={() => (canInstall ? void promptInstall() : setHelping(true))}>
          <Download size={19} aria-hidden />
          Install app
        </button>
      )}
      {helping && (
        <Modal title="Install SceneHunt" onClose={() => setHelping(false)}>
          <div className="px-5 pb-5">
            <p className="text-muted">Your browser needs you to do this part:</p>
            <ol className="mt-3 list-decimal space-y-2 pl-5">{installSteps().map((step) => <li key={step}>{step}</li>)}</ol>
            <button className="btn btn-quiet mt-5" onClick={() => setHelping(false)}>Got it</button>
          </div>
        </Modal>
      )}
    </section>
  );
}
