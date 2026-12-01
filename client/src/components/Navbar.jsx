import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useSite } from '../context/SiteContext.jsx';
import { DEFAULT_NAV } from '../utils/format.js';
import { CloseIcon, MenuIcon } from './Icons.jsx';

export default function Navbar() {
  const { settings, profile } = useSite();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const btnRef = useRef(null);
  const links = settings?.site?.navLinks?.length ? settings.site.navLinks : DEFAULT_NAV;
  const cta = links.find((l) => l.path === '/hire-me');
  const regular = links.filter((l) => l !== cta);
  const brand = profile?.name || settings?.site?.title || 'Portfolio';

  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur-sm">
      <div className="page flex overflow-hidden h-16 items-center justify-between gap-6">
    <Link to="/" className="flex overflow-hidden shrink-0 items-center gap-2 font-display text-xl text-ink no-underline">
  {settings?.site?.logo ? (
    <img
      src={settings.site.logo}
      alt={`${brand} logo`}
      className="h-[150px] overflow-hidden w-[150px] max-w-[200px] object-contain"
    />
  ) : (
    <span>{brand}</span>
  )}
</Link>
        <nav aria-label="Main" className="hidden items-center gap-6 lg:flex">
          {regular.map((l) => (
            <NavLink key={l.path} to={l.path} end={l.path === '/'} className="nav-link">{l.label}</NavLink>
          ))}
          {cta && <Link to={cta.path} className="btn btn-primary btn-sm">{cta.label}</Link>}
        </nav>

        <button ref={btnRef} type="button" className="btn btn-ghost btn-sm lg:hidden" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)}>
          {open ? <CloseIcon /> : <MenuIcon />}
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-line bg-white lg:hidden">
          <ul className="page flex flex-col gap-1 py-4">
            {links.map((l) => (
              <li key={l.path}>
                <NavLink to={l.path} end={l.path === '/'} className={({ isActive }) => `block rounded-sm px-3 py-3 text-base font-medium no-underline ${isActive ? 'bg-surface text-primary' : 'text-ink'}`}>
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}