import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { TmdbError } from '../../lib/tmdb';

interface MessageProps {
  title: string;
  body: string;
  action?: ReactNode;
}

export const Message = ({ title, body, action }: MessageProps) => (
  <div className="rise max-w-xl py-12 md:py-20">
    <h2 className="heading">{title}</h2>
    <p className="mt-3 text-muted">{body}</p>
    {action && <div className="mt-6 flex flex-wrap gap-3">{action}</div>}
  </div>
);

const COPY = {
  offline: ['You are offline', 'This has not been saved on your device yet. It will load by itself when you reconnect.'],
  'not-found': ['Nothing at this address', 'TMDB has no entry here. It may have been merged or removed.'],
  config: ['TMDB rejected the API key', 'Check that VITE_TMDB_API_KEY is set to a valid key, then rebuild the app.'],
  server: ['TMDB did not respond properly', 'The problem is on their side and is usually brief.'],
} as const;

export function ErrorMessage({ error, onRetry }: { error: TmdbError; onRetry: () => void }) {
  const [title, body] = COPY[error.kind];
  return (
    <div role="alert">
      <Message
        title={title}
        body={body}
        action={
          <>
            {error.kind !== 'not-found' && <button className="btn btn-primary" onClick={onRetry}>Try again</button>}
            {error.kind === 'offline'
              ? <Link className="btn btn-quiet" to="/library" viewTransition>Open your library</Link>
              : <Link className="btn btn-quiet" to="/" viewTransition>Go home</Link>}
          </>
        }
      />
    </div>
  );
}
