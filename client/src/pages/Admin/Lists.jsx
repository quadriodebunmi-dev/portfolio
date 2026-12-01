import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { formatNaira, formatDateTime } from '../../utils/format.js';
import { ErrorState, LoadingState, EmptyState } from '../../components/States.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import { statusClass } from './Overview.jsx';

export function Supports() {
  const [state, setState] = useState({ loading: true });
  useEffect(() => { api.get('/admin/supports').then((r) => setState({ loading: false, ...r })).catch((error) => setState({ loading: false, error })); }, []);
  if (state.loading) return <LoadingState />;
  if (state.error) return <ErrorState error={state.error} />;
  return (
    <div>
      <h2 className="mb-6 text-3xl">Support payments</h2>
      {state.items.length === 0 ? <EmptyState title="No support payments yet" /> : (
        <div className="overflow-x-auto rounded-md border border-line">
          <table className="table">
            <thead><tr><th scope="col">Date</th><th scope="col">Supporter</th><th scope="col">Amount</th><th scope="col">Message</th><th scope="col">Payment</th><th scope="col">Thank-you email</th></tr></thead>
            <tbody>{state.items.map((s) => (
              <tr key={s._id}><td>{formatDateTime(s.createdAt)}</td><td>{s.supporterName}<br /><span className="text-muted">{s.supporterEmail}</span></td><td>{formatNaira(s.amount)}</td><td className="max-w-xs">{s.message || '-'}</td><td><span className={`badge ${statusClass(s.paymentStatus)}`}>{s.paymentStatus}</span></td><td>{s.paymentStatus === 'success' ? <span className={`badge ${statusClass(s.thankYouEmailStatus)}`}>{s.thankYouEmailStatus}</span> : '-'}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function Messages() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [state, setState] = useState({ loading: true });
  const [toDelete, setToDelete] = useState(null);
  const load = useCallback(() => api.get(`/admin/messages?${new URLSearchParams(Object.entries({ status, q }).filter(([, v]) => v))}`).then((r) => setState({ loading: false, ...r })).catch((error) => setState({ loading: false, error })), [status, q]);
  useEffect(() => { load(); }, [load]);
  const mark = async (m, s) => { await api.patch(`/admin/messages/${m._id}`, { status: s }); load(); };
  const del = async () => { await api.del(`/admin/messages/${toDelete._id}`); setToDelete(null); load(); };
  return (
    <div>
      <h2 className="mb-6 text-3xl">Messages</h2>
      <div className="mb-5 flex flex-wrap gap-3">
        <select className="input w-auto" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All</option><option value="unread">Unread</option><option value="read">Read</option><option value="resolved">Resolved</option></select>
        <input className="input w-auto min-w-[14rem]" placeholder="Search messages" aria-label="Search messages" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {state.loading ? <LoadingState /> : state.error ? <ErrorState error={state.error} onRetry={load} /> : state.items.length === 0 ? <EmptyState title="No messages" /> : (
        <ul className="space-y-4">
          {state.items.map((m) => (
            <li key={m._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-medium">{m.subject}</p><p className="text-sm text-muted">{m.name} · <a href={`mailto:${m.email}`}>{m.email}</a> · {formatDateTime(m.createdAt)}</p></div>
                <span className={`badge ${m.status === 'unread' ? 'badge-warn' : m.status === 'resolved' ? 'badge-ok' : ''}`}>{m.status}</span>
              </div>
              <p className="rich mt-3">{m.message}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {m.status !== 'read' && <button className="btn btn-ghost btn-sm" onClick={() => mark(m, 'read')}>Mark read</button>}
                {m.status !== 'unread' && <button className="btn btn-ghost btn-sm" onClick={() => mark(m, 'unread')}>Mark unread</button>}
                {m.status !== 'resolved' && <button className="btn btn-ghost btn-sm" onClick={() => mark(m, 'resolved')}>Resolve</button>}
                <button className="btn btn-danger btn-sm" onClick={() => setToDelete(m)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog open={Boolean(toDelete)} title="Delete message?" onConfirm={del} onCancel={() => setToDelete(null)}>This message will be removed permanently.</ConfirmDialog>
    </div>
  );
}

export function AuditLog() {
  const [state, setState] = useState({ loading: true });
  useEffect(() => { api.get('/admin/audit-logs').then((r) => setState({ loading: false, ...r })).catch((error) => setState({ loading: false, error })); }, []);
  if (state.loading) return <LoadingState />;
  if (state.error) return <ErrorState error={state.error} />;
  return (
    <div>
      <h2 className="mb-6 text-3xl">Activity log</h2>
      <div className="overflow-x-auto rounded-md border border-line">
        <table className="table">
          <thead><tr><th scope="col">When</th><th scope="col">Admin</th><th scope="col">Action</th><th scope="col">Resource</th><th scope="col">IP</th></tr></thead>
          <tbody>{state.items.map((l) => <tr key={l._id}><td>{formatDateTime(l.createdAt)}</td><td>{l.adminEmail || '-'}</td><td>{l.action}</td><td>{l.resource}{l.resourceId ? ` · ${String(l.resourceId).slice(-6)}` : ''}</td><td>{l.ip}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
