import PageHeader from '../components/PageHeader.jsx';
import ContactForm from '../components/ContactForm.jsx';
import { socialIcon } from '../components/Icons.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { useSeo } from '../hooks/useSeo.js';

export default function Contact() {
  useSeo({ title: 'Contact', description: 'Send a message or get in touch.' });
  const { settings, profile } = useSite();
  const c = settings?.contact || {};
  const email = profile?.contactEmail;
  return (
    <>
      <PageHeader title="Contact">{c.pageText}</PageHeader>
      <div className="page section grid gap-14 lg:grid-cols-[1.3fr_0.7fr]">
        <ContactForm />
        <aside className="space-y-6">
          {email && <div><h2 className="text-xl">Email</h2><a href={`mailto:${email}`}>{email}</a></div>}
          {c.phone && <div><h2 className="text-xl">Phone</h2><p>{c.phone}</p></div>}
          {c.location && <div><h2 className="text-xl">Location</h2><p>{c.location}</p></div>}
          {profile?.socialLinks?.length > 0 && (
            <div>
              <h2 className="mb-3 text-xl">Elsewhere</h2>
              <ul className="space-y-2">
                {profile.socialLinks.map((s) => {
                  const Icon = socialIcon(s.label);
                  return <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2"><Icon />{s.label}<span className="sr-only"> (opens in a new tab)</span></a></li>;
                })}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
