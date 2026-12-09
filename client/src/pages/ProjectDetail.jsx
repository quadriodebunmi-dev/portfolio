import { Link, useParams } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch.js';
import { useSeo } from '../hooks/useSeo.js';
import { ErrorState, LoadingState } from '../components/States.jsx';
import { formatDate } from '../utils/format.js';
import NotFound from './NotFound.jsx';
import ImageSlider, { galleryImages } from '../components/ImageSlider.jsx';

export default function ProjectDetail() {
  const { slug } = useParams();
  const { data, loading, error } = useFetch(`/projects/${slug}`);
  useSeo({ title: data?.item?.title, description: data?.item?.description, image: data?.item?.coverImage });
  if (loading) return <LoadingState />;
  if (error?.status === 404) return <NotFound />;
  if (error) return <div className="page"><ErrorState error={error} /></div>;
  const p = data.item;
  return (
    <article className="page section">
      <Link to="/projects" className="text-sm font-medium">Back to projects</Link>
      <h1 className="mt-4" style={{ fontSize: 'clamp(2.25rem, 5vw, 3.5rem)' }}>{p.title}</h1>
      {p.description && <p className="prose-measure mt-4 text-xl text-muted">{p.description}</p>}
      <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-3 text-sm">
        {p.category && <div><dt className="text-muted">Category</dt><dd>{p.category}</dd></div>}
        {p.completedAt && <div><dt className="text-muted">Completed</dt><dd>{formatDate(p.completedAt, { year: 'numeric', month: 'long' })}</dd></div>}
      </dl>
      {galleryImages(p).length > 0 && (
        <ImageSlider images={galleryImages(p)} alt={p.title} ratio="aspect-[16/9]" fit="object-contain" thumbs autoPlay controls className="mt-10 overflow-hidden rounded-md" />
      )}
      {p.details && <div className="rich prose-measure mt-10 text-lg">{p.details}</div>}
      {p.technologies?.length > 0 && (
        <ul className="mt-8 flex flex-wrap gap-2" aria-label="Technologies used">{p.technologies.map((t) => <li key={t} className="badge">{t}</li>)}</ul>
      )}
      <div className="mt-8 flex gap-3">
        {p.liveUrl && <a className="btn btn-primary" href={p.liveUrl} target="_blank" rel="noopener noreferrer">Visit live demo</a>}
        {p.sourceUrl && <a className="btn btn-ghost" href={p.sourceUrl} target="_blank" rel="noopener noreferrer">View source</a>}
      </div>
    </article>
  );
}
