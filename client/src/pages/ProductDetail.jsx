import { Link, useParams } from 'react-router-dom';
import CheckoutForm from '../components/CheckoutForm.jsx';
import PriceDisplay from '../components/PriceDisplay.jsx';
import { ErrorState, LoadingState } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useSeo } from '../hooks/useSeo.js';
import { formatBytes } from '../utils/format.js';
import NotFound from './NotFound.jsx';
import Media from '../components/Media.jsx';

export default function ProductDetail({ kind }) {
  const { slug } = useParams();
  const { data, loading, error } = useFetch(`/${kind}/${slug}`);
  const p = data?.item;
  useSeo({ title: p?.seoTitle || p?.title, description: p?.seoDescription || p?.description?.slice(0, 160), image: p?.coverImage });
  if (loading) return <LoadingState />;
  if (error?.status === 404) return <NotFound />;
  if (error) return <div className="page"><ErrorState error={error} /></div>;
  const isCode = kind === 'source-codes';
  return (
    <div className="page section grid gap-12 lg:grid-cols-[1.4fr_1fr]">
      <article>
        <Link to={`/${kind}`} className="text-sm font-medium">Back to {isCode ? 'source codes' : 'e-books'}</Link>
        <h1 className="mt-4" style={{ fontSize: 'clamp(2.25rem, 5vw, 3.5rem)' }}>{p.title}</h1>
        <p className="mt-3"><PriceDisplay product={p} large /></p>
        {p.coverImage && <Media src={p.coverImage} alt={`Cover of ${p.title}`} controls className="mt-8 w-full rounded-md border border-line" />}
        {p.description && <div className="rich prose-measure mt-8">{p.description}</div>}

        {p.features?.length > 0 && (
          <section className="mt-10">
            <h2 className="text-2xl">What is included</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
          </section>
        )}
        {(p.technologies?.length > 0 || p.version || p.prerequisites) && (
          <section className="mt-10">
            <h2 className="text-2xl">Requirements</h2>
            {p.technologies?.length > 0 && <ul className="mt-4 flex flex-wrap gap-2" aria-label="Technologies">{p.technologies.map((t) => <li key={t} className="badge">{t}</li>)}</ul>}
            {p.version && <p className="mt-3 text-muted">Version {p.version}</p>}
            {p.prerequisites && <p className="rich mt-3">{p.prerequisites}</p>}
          </section>
        )}
        {p.licenseTerms && (
          <section className="mt-10 rounded-md border border-line bg-surface p-5">
            <h2 className="text-2xl">License and usage terms</h2>
            <p className="rich mt-3 text-[0.97rem]">{p.licenseTerms}</p>
          </section>
        )}
        <div className="mt-8 flex flex-wrap gap-3 text-sm font-medium">
          {p.demoUrl && <a href={p.demoUrl} target="_blank" rel="noopener noreferrer">Live demo</a>}
          {p.previewUrl && <a href={p.previewUrl} target="_blank" rel="noopener noreferrer">Preview a sample</a>}
        </div>
        {p.fileName && <p className="mt-6 text-sm text-muted">Delivered as {p.fileName}{p.fileSize ? ` (${formatBytes(p.fileSize)})` : ''}.</p>}
      </article>
      <aside className="lg:sticky lg:top-24 lg:self-start"><CheckoutForm product={p} /></aside>
    </div>
  );
}
