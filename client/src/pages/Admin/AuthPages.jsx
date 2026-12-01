import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import { useSeo } from '../../hooks/useSeo.js';

function Shell({ title, children }) {
  useSeo({ title, noindex: true });
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="card w-full max-w-md p-8"><h1 className="mb-6" style={{ fontSize: '2rem' }}>{title}</h1>{children}</div>
    </div>
  );
}

export function Login() {
  const { admin, login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  if (admin) return <Navigate to="/admin" replace />;
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try { await login(f.email, f.password); nav('/admin', { replace: true }); } catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <Shell title="Admin sign in">
      <form onSubmit={submit}>
        <label className="field"><span className="label">Email</span><input className="input" type="email" autoComplete="username" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label className="field"><span className="label">Password</span><input className="input" type="password" autoComplete="current-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        {err && <p className="alert alert-error mb-4" role="alert">{err}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="mt-4 text-sm"><Link to="/admin/forgot-password">Forgot your password?</Link></p>
      </form>
    </Shell>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try { setMsg({ ok: true, text: (await api.post('/admin/auth/forgot-password', { email })).message }); } catch (x) { setMsg({ ok: false, text: x.message }); } finally { setBusy(false); }
  }
  return (
    <Shell title="Reset password">
      <form onSubmit={submit}>
        <label className="field"><span className="label">Admin email</span><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        {msg && <p className={`alert mb-4 ${msg.ok ? 'alert-ok' : 'alert-error'}`} role="status">{msg.text}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        <p className="mt-4 text-sm"><Link to="/admin/login">Back to sign in</Link></p>
      </form>
    </Shell>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try { await api.post('/admin/auth/reset-password', { token: params.get('token') || '', password }); setMsg({ ok: true, text: 'Password updated. You can now sign in.' }); } catch (x) { setMsg({ ok: false, text: x.fields?.password || x.message }); } finally { setBusy(false); }
  }
  return (
    <Shell title="Choose a new password">
      <form onSubmit={submit}>
        <label className="field"><span className="label">New password</span><input className="input" type="password" autoComplete="new-password" minLength={12} required value={password} onChange={(e) => setPassword(e.target.value)} /><span className="help">At least 12 characters.</span></label>
        {msg && <p className={`alert mb-4 ${msg.ok ? 'alert-ok' : 'alert-error'}`} role="status">{msg.text}</p>}
        <button className="btn btn-primary w-full" disabled={busy || msg?.ok}>{busy ? 'Saving…' : 'Update password'}</button>
        <p className="mt-4 text-sm"><Link to="/admin/login">Go to sign in</Link></p>
      </form>
    </Shell>
  );
}
