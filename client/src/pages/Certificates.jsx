import PageHeader from '../components/PageHeader.jsx';
import CertificateCard from '../components/CertificateCard.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useSeo } from '../hooks/useSeo.js';
import { useGrid } from '../hooks/useGrid.js';

export default function Certificates() {
  useSeo({ title: 'Certificates', description: 'Professional certificates and credentials.' });
  const { data, loading, error, reload } = useFetch('/certificates');
  const grid = useGrid('certificates');
  return (
    <>
      <PageHeader title="Certificates">Courses completed and credentials earned.</PageHeader>
      <div className="page section">
        {loading ? <LoadingState /> : error ? <ErrorState error={error} onRetry={reload} /> : data.items.length === 0 ? (
          <EmptyState title="No certificates published yet">Check back soon.</EmptyState>
        ) : (
          <div className={grid.className}>{data.items.map((c) => <CertificateCard key={c._id} certificate={c} />)}</div>
        )}
      </div>
    </>
  );
}
