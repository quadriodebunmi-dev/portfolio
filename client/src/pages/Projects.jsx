import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import ProjectCard from '../components/ProjectCard.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useSeo } from '../hooks/useSeo.js';
import { useGrid } from '../hooks/useGrid.js';

export default function Projects() {
  useSeo({ title: 'Projects', description: 'Selected software projects and case studies.' });
  const { data, loading, error, reload } = useFetch('/projects');
  const grid = useGrid('projects');
  return (
    <>
      <PageHeader title="Projects">Things I have designed, built and shipped.
          <nav aria-label="More from me" className="flex flex-wrap items-center gap-3 border-t border-line pt-8">
          <span className="text-muted">Looking for more?</span>
          <Link to="/source-codes" className="btn btn-ghost btn-sm">Source codes</Link>
          <Link to="/ebooks" className="btn btn-ghost btn-sm">E-books</Link>
          <Link to="/support" className="btn btn-ghost btn-sm">Support me</Link>
        </nav>
      </PageHeader>
      
      <div className="page section">
        
        {loading ? <LoadingState /> : error ? <ErrorState error={error} onRetry={reload} /> : data.items.length === 0 ? (
          <EmptyState title="No projects published yet">Check back soon.</EmptyState>
        ) : (
          <div className={grid.className}>{data.items.map((p) => <ProjectCard key={p._id} project={p} />)}</div>
        )}

      
      </div>
    </>
  );
}