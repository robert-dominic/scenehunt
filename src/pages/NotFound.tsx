import { Link } from 'react-router-dom';
import { Message } from '../components/ui/Message';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function Component() {
  useDocumentTitle('Page not found');
  return (
    <div className="page gutter">
      <h1 className="page-title">Page not found</h1>
      <Message title="This scene was cut" body="The address does not match any screen in SceneHunt."
        action={<Link to="/" viewTransition className="btn btn-primary">Go home</Link>} />
    </div>
  );
}
