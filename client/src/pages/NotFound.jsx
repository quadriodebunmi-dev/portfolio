import { Link } from 'react-router-dom';
import { useSeo } from '../hooks/useSeo.js';

export default function NotFound() {
  useSeo({ title: 'Page not found', noindex: true });
  return (
    <div className="page section text-center">
      <p className="font-display text-7xl text-primary">404</p>
      <h1 className="mt-4" style={{ fontSize: '2.25rem' }}>We can’t find that page</h1>
      <p className="mt-3 text-muted">The link may be broken or the page may have moved.</p>
      <Link to="/" className="btn btn-primary mt-8">Go to the home page</Link>
    </div>
  );
}
