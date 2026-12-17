import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { Link } from 'react-router-dom';

export default function NotFound() {
  useDocumentMeta('Page not found','Find your way back to the Marvel Nexus library.');
  return (
    <div>
      <h1 className="font-display text-4xl font-extrabold">Page not found</h1>
      <p className="mt-2 text-mute">That address does not exist. <Link to="/" className="text-crimson underline">Go to the homepage</Link>.</p>
    </div>
  );
}
