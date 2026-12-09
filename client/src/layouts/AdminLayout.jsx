import { useState } from 'react';
import { NavLink, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useSeo } from '../hooks/useSeo.js';
import { LoadingState } from '../components/States.jsx';
import { MenuIcon, CloseIcon } from '../components/Icons.jsx';

const NAV = [
  ['Overview', '/admin', true],
  ['Profile', '/admin/profile'],
  ['Tools', '/admin/tools'],
  ['Projects', '/admin/projects'],
  ['Certificates', '/admin/certificates'],
  ['Testimonials', '/admin/testimonials'],
  ['E-books', '/admin/ebooks'],
  ['Source codes', '/admin/source-codes'],
  ['Orders', '/admin/orders'],
  ['Support payments', '/admin/supports'],
  ['Messages', '/admin/messages'],
  ['Support settings', '/admin/settings/support'],
  ['Hire me page', '/admin/settings/hire-me'],
  ['Contact page', '/admin/settings/contact'],
  ['Card layout', '/admin/settings/layout'],
  ['Site settings', '/admin/settings/site'],
  ['Activity log', '/admin/audit'],
];

export default function AdminLayout() {
  useSeo({ title: 'Admin', noindex: true });
  const { admin, checking, logout } = useAuth();
  const [open, setOpen] = useState(false);
  if (checking) return <LoadingState />;
  if (!admin) return <Navigate to="/admin/login" replace />;
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <header className="flex items-center justify-between border-b border-line px-4 py-3 lg:hidden">
        <span className="font-display text-xl">Admin</span>
        <button className="btn btn-ghost btn-sm" aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen(!open)}>{open ? <CloseIcon /> : <MenuIcon />}<span className="sr-only">Menu</span></button>
      </header>
      <aside id="admin-nav" className={`${open ? 'block' : 'hidden'} border-r border-line bg-surface lg:block`}>
        <div className="sticky top-0 flex max-h-screen flex-col overflow-y-auto p-4">
          <p className="mb-4 hidden px-3 font-display text-2xl lg:block">Admin</p>
          <nav aria-label="Admin">
            <ul className="space-y-0.5">
              {NAV.map(([label, to, end]) => (
                <li key={to}><NavLink to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `block rounded-sm px-3 py-2 text-[0.95rem] no-underline ${isActive ? 'bg-white font-medium text-primary shadow-soft' : 'text-ink hover:bg-white'}`}>{label}</NavLink></li>
              ))}
            </ul>
          </nav>
          <div className="mt-6 border-t border-line px-3 pt-4 text-sm">
            <p className="truncate text-muted">{admin.email}</p>
            <div className="mt-3 flex gap-2"><a href="/" className="btn btn-ghost btn-sm">View site</a><button className="btn btn-ghost btn-sm" onClick={logout}>Sign out</button></div>
          </div>
        </div>
      </aside>
      <main className="min-w-0 p-5 sm:p-8"><Outlet /></main>
    </div>
  );
}
