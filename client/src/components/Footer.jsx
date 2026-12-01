import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';
import { DEFAULT_NAV } from '../utils/format.js';
import { socialIcon } from './Icons.jsx';

export default function Footer() {
  const { settings, profile } = useSite();
  const links = settings?.site?.navLinks?.length ? settings.site.navLinks : DEFAULT_NAV;
  const extra = settings?.site?.footerLinks || [];
  const socials = profile?.socialLinks || [];
  const name = profile?.name || settings?.site?.title || '';
  return (
    <footer className="border-t border-line bg-surface">
      <div className="page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-2xl">{name}</p>
          {profile?.title && <p className="mt-1 text-muted">{profile.title}</p>}
          {socials.length > 0 && (
            <ul className="mt-5 flex gap-3">
              {socials.map((s) => {
                const Icon = socialIcon(s.label);
                return (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex h-10 w-10 items-center justify-center rounded-sm border border-line bg-white text-ink hover:border-primary hover:text-primary">
                      <Icon />
                      <span className="sr-only">{s.label} (opens in a new tab)</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <nav aria-label="Footer">
          <p className="mb-3 font-medium">Pages</p>
          <ul className="space-y-2 text-[0.95rem]">
            {links.map((l) => (
              <li key={l.path}><Link to={l.path} className="text-ink no-underline hover:text-primary">{l.label}</Link></li>
            ))}
          </ul>
        </nav>
        {extra.length > 0 && (
          <nav aria-label="More links">
            <p className="mb-3 font-medium">More</p>
            <ul className="space-y-2 text-[0.95rem]">
              {extra.map((l) => (
                <li key={l.url}>{/^https?:/.test(l.url) ? <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-ink no-underline hover:text-primary">{l.label}</a> : <Link to={l.url} className="text-ink no-underline hover:text-primary">{l.label}</Link>}</li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      <div className="border-t border-line">
        <p className="page py-5 text-sm text-muted">© {new Date().getFullYear()} {name}. All rights reserved.</p>
      </div>
    </footer>
  );
}
