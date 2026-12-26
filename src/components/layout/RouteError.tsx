import { useOnline } from '../../store/connectivity';
import { Message } from '../ui/Message';

/** Shown when a screen crashes or its code cannot be downloaded. */
export function RouteError() {
  const online = useOnline();
  return (
    <main className="page gutter">
      <Message
        title={online ? 'This screen failed to open' : 'This screen is not saved for offline use'}
        body={online ? 'Reloading usually fixes it. Your library is safe.' : 'Reconnect once and it will be available offline after that.'}
        action={<button className="btn btn-primary" onClick={() => location.reload()}>Reload</button>}
      />
    </main>
  );
}
