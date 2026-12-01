import PageHeader from '../components/PageHeader.jsx';
import ProjectCard from '../components/ProjectCard.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useSeo } from '../hooks/useSeo.js';

export default function Projects() {
  useSeo({ title: 'Projects', description: 'Selected software projects and case studies.' });
  const { data, loading, error, reload } = useFetch('/projects');
  return (
    <>
      <PageHeader title="Projects">Things I have designed, built and shipped.</PageHeader>
      <div className="page section">
        {loading ? <LoadingState /> : error ? <ErrorState error={error} onRetry={reload} /> : data.items.length === 0 ? (
          <EmptyState title="No projects published yet">Check back soon.</EmptyState>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{data.items.map((p) => <ProjectCard key={p._id} project={p} />)}</div>
        )}
      </div>
    </>
  );
}
