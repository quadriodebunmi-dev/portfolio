import PageHeader from '../components/PageHeader.jsx';
import TestimonialCard from '../components/TestimonialCard.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useSeo } from '../hooks/useSeo.js';
import { useGrid } from '../hooks/useGrid.js';

export default function Testimonials() {
  useSeo({ title: 'Testimonials', description: 'What clients and collaborators say about working together.' });
  const { data, loading, error, reload } = useFetch('/testimonials');
  const grid = useGrid('testimonials');
  return (
    <>
      <PageHeader title="Testimonials">Kind words from people I have worked with.</PageHeader>
      <div className="page section">
        {loading ? <LoadingState /> : error ? <ErrorState error={error} onRetry={reload} /> : data.items.length === 0 ? (
          <EmptyState title="No testimonials yet" />
        ) : (
          <div className={grid.className}>{data.items.map((t) => <TestimonialCard key={t._id} item={t} />)}</div>
        )}
      </div>
    </>
  );
}
