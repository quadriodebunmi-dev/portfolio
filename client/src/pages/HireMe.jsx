import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { ErrorState, LoadingState } from '../components/States.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { api } from '../services/api.js';
import { useSeo } from '../hooks/useSeo.js';

const AVAILABILITY = {
  available: { label: 'Available for new projects', cls: 'badge-ok' },
  limited: { label: 'Limited availability', cls: 'badge-warn' },
  unavailable: { label: 'Not taking new projects', cls: 'badge-bad' },
};

export default function HireMe() {
  useSeo({ title: 'Hire me', description: 'Services, process and availability for working together.' });
  const { settings, profile, loading, error } = useSite();
  if (loading) return <LoadingState />;
  if (error) return <div className="page"><ErrorState error={error} /></div>;
  const h = settings.hireMe;
  const a = AVAILABILITY[h.availability] || AVAILABILITY.available;
  return (
    <>
      <PageHeader title="Hire me">{h.statement}</PageHeader>
      <div className="page section">
        <p><span className={`badge ${a.cls}`}>{a.label}</span>{h.availabilityNote && <span className="ml-3 text-muted">{h.availabilityNote}</span>}</p>

        {h.services.length > 0 && (
          <section className="mt-12">
            <h2>Services</h2>
            <ul className="mt-6 grid gap-6 md:grid-cols-2">
              {h.services.map((s) => (
                <li key={s.title} className="card p-6"><h3>{s.title}</h3><p className="mt-2 text-muted">{s.description}</p></li>
              ))}
            </ul>
          </section>
        )}

        {h.process.length > 0 && (
          <section className="mt-16">
            <h2>How we would work together</h2>
            <ol className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {h.process.map((p, i) => (
                <li key={p.title} className="border-l-2 border-primary pl-5">
                  <p className="text-sm text-muted">Step {i + 1}</p>
                  <h3 className="mt-1">{p.title}</h3>
                  <p className="mt-2 text-muted">{p.description}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        <div className="mt-16 flex flex-wrap gap-3">
          <Link to="/contact?subject=Start%20a%20project" className="btn btn-primary">Start a project</Link>
          {profile?.hasResume && <a href={api.url('/resume')} className="btn btn-ghost">Download résumé</a>}
        </div>
      </div>
    </>
  );
}
