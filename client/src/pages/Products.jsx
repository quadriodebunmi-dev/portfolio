import PageHeader from '../components/PageHeader.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useSeo } from '../hooks/useSeo.js';
import { useGrid } from '../hooks/useGrid.js';

const CONFIG = {
  ebooks: { title: 'E-books', intro: 'Guides and references you can download and keep.', empty: 'No e-books are available yet.' },
  'source-codes': { title: 'Source codes', intro: 'Production-ready code packages with clear licenses.', empty: 'No source-code packages are available yet.' },
};

export default function Products({ kind }) {
  const c = CONFIG[kind];
  useSeo({ title: c.title, description: c.intro });
  const { data, loading, error, reload } = useFetch(`/${kind}`);
  const grid = useGrid(kind === 'ebooks' ? 'ebooks' : 'sourceCodes');
  return (
    <>
      <PageHeader title={c.title}>{c.intro}</PageHeader>
      <div className="page section">
        {loading ? <LoadingState /> : error ? <ErrorState error={error} onRetry={reload} /> : data.items.length === 0 ? (
          <EmptyState title={c.empty} />
        ) : (
          <div className={grid.className}>{data.items.map((p) => <ProductCard key={p._id} product={p} basePath={`/${kind}`} />)}</div>
        )}
      </div>
    </>
  );
}
