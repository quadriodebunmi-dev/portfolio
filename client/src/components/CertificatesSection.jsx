import { Link } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch.js';
import CertificateCard from './CertificateCard.jsx';
import { useGrid } from '../hooks/useGrid.js';

/** Home page teaser: featured certificates (or the first few) with a link to the full page. Hidden when there are none. */
export default function CertificatesSection({ limit }) {
  const { data } = useFetch('/certificates');
  const grid = useGrid('certificates');
  const items = data?.items || [];
  if (!items.length) return null;
  const featured = items.filter((c) => c.isFeatured);
  const shown = (featured.length ? featured : items).slice(0, limit ?? Math.max(3, grid.columns.desktop)); // at least one full row
  return (
    <section className="section" aria-labelledby="certificates-heading">
      <div className="page">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 id="certificates-heading">Certificates</h2>
          <Link to="/certificates" className="font-medium">See all certificates</Link>
        </div>
        <div className={grid.className}>
          {shown.map((c) => <CertificateCard key={c._id} certificate={c} />)}
        </div>
      </div>
    </section>
  );
}
