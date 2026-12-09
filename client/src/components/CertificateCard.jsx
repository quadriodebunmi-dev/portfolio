import { formatDate } from '../utils/format.js';

const MONTH_YEAR = { year: 'numeric', month: 'short' };

export default function CertificateCard({ certificate: c }) {
  const expired = c.expiryDate && new Date(c.expiryDate) < new Date();
  const image = c.image ? (
    <img src={c.image} alt={`${c.title} certificate`} loading="lazy" className="h-full w-full object-contain" />
  ) : (
    <div className="flex h-full w-full items-center justify-center bg-surface font-display text-4xl text-primary/70" aria-hidden="true">{c.title.slice(0, 1)}</div>
  );
  return (
    <article className="card card-hover flex h-full flex-col overflow-hidden">
      {c.image ? (
        <a href={c.image} target="_blank" rel="noopener noreferrer" className="block aspect-[4/3] w-full overflow-hidden bg-surface">
          {image}
          <span className="sr-only">View the {c.title} certificate full size (opens in a new tab)</span>
        </a>
      ) : (
        <div className="aspect-[4/3] w-full overflow-hidden">{image}</div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <h3>{c.title}</h3>
        {c.issuer && <p className="mt-1 font-medium text-muted">{c.issuer}</p>}
        {(c.issueDate || c.expiryDate) && (
          <p className="mt-1 text-sm text-muted">
            {c.issueDate && <>Issued {formatDate(c.issueDate, MONTH_YEAR)}</>}
            {c.issueDate && c.expiryDate && ' · '}
            {c.expiryDate && <>{expired ? 'Expired' : 'Expires'} {formatDate(c.expiryDate, MONTH_YEAR)}</>}
          </p>
        )}
        {c.description && <p className="mt-3 line-clamp-3 text-[0.97rem] text-muted">{c.description}</p>}
        {c.skills?.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Skills covered">
            {c.skills.slice(0, 6).map((t) => <li key={t} className="badge">{t}</li>)}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-5 text-sm">
          {c.credentialUrl && <a className="font-medium" href={c.credentialUrl} target="_blank" rel="noopener noreferrer">Verify<span className="sr-only"> {c.title} (opens in a new tab)</span></a>}
          {c.credentialId && <span className="text-muted">ID: {c.credentialId}</span>}
        </div>
      </div>
    </article>
  );
}
