import { Fragment, useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { formatNaira, formatDateTime } from '../../utils/format.js';
import { ErrorState, LoadingState, EmptyState } from '../../components/States.jsx';
import { statusClass } from './Overview.jsx';

export default function Orders() {
  const [filters, setFilters] = useState({ status: '', email: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true });
  const [open, setOpen] = useState(null);
  const [msg, setMsg] = useState(null);

  const qs = useCallback((extra = {}) => new URLSearchParams(Object.entries({ ...filters, ...extra }).filter(([, v]) => v)).toString(), [filters]);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      setState({ loading: false, ...(await api.get(`/admin/orders?${qs({ page })}`)) });
    } catch (error) {
      setState({ loading: false, error });
    }
  }, [qs, page]);
  useEffect(() => { load(); }, [load]);

  async function resend(o) {
    setMsg(null);
    try {
      const r = await api.post(`/admin/orders/${o._id}/resend`);
      setMsg({ ok: r.ok, text: r.message });
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    }
    load();
  }

  const set = (k) => (e) => { setPage(1); setFilters({ ...filters, [k]: e.target.value }); };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl">Orders</h2>
        <a className="btn btn-ghost" href={api.url(`/admin/orders/export.csv?${qs()}`)}>Export CSV</a>
      </div>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label><span className="mb-1 block text-sm">Status</span><select className="input" value={filters.status} onChange={set('status')}><option value="">All</option>{['success', 'pending', 'failed', 'cancelled', 'refunded'].map((s) => <option key={s}>{s}</option>)}</select></label>
        <label><span className="mb-1 block text-sm">Buyer email</span><input className="input" value={filters.email} onChange={set('email')} /></label>
        <label><span className="mb-1 block text-sm">From</span><input className="input" type="date" value={filters.from} onChange={set('from')} /></label>
        <label><span className="mb-1 block text-sm">To</span><input className="input" type="date" value={filters.to} onChange={set('to')} /></label>
      </div>
      {msg && <p className={`alert mb-4 ${msg.ok ? 'alert-ok' : 'alert-error'}`} role="status">{msg.text}</p>}
      {state.loading ? <LoadingState /> : state.error ? <ErrorState error={state.error} onRetry={load} /> : state.items.length === 0 ? <EmptyState title="No orders match" /> : (
        <>
          <div className="overflow-x-auto rounded-md border border-line">
            <table className="table">
              <thead><tr><th scope="col">Date</th><th scope="col">Buyer</th><th scope="col">Items</th><th scope="col">Amount</th><th scope="col">Payment</th><th scope="col">Email</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {state.items.map((o) => (
                  <Fragment key={o._id}>
                    <tr>
                      <td>{formatDateTime(o.createdAt)}</td>
                      <td>{o.buyerName}<br /><span className="text-muted">{o.buyerEmail}</span></td>
                      <td>{o.items.map((i) => i.title).join(', ')}</td>
                      <td>{formatNaira(o.amount)}</td>
                      <td><span className={`badge ${statusClass(o.paymentStatus)}`}>{o.paymentStatus}</span></td>
                      <td>{o.paymentStatus === 'success' ? <span className={`badge ${statusClass(o.emailStatus)}`}>{o.emailStatus}</span> : '-'}</td>
                      <td><div className="flex gap-2"><button className="btn btn-ghost btn-sm" aria-expanded={open === o._id} onClick={() => setOpen(open === o._id ? null : o._id)}>Details</button>{o.paymentStatus === 'success' && <button className="btn btn-ghost btn-sm" onClick={() => resend(o)}>Resend email</button>}</div></td>
                    </tr>
                    {open === o._id && (
                      <tr><td colSpan="7" className="bg-surface">
                        <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                          <div><dt className="text-muted">Reference</dt><dd className="break-all">{o.paymentReference}</dd></div>
                          <div><dt className="text-muted">Paid at</dt><dd>{formatDateTime(o.paidAt) || '-'}</dd></div>
                          <div><dt className="text-muted">Paystack channel</dt><dd>{o.paystack?.channel || '-'}</dd></div>
                          <div><dt className="text-muted">Email attempts</dt><dd>{o.emailAttempts}</dd></div>
                          {o.failureReason && <div><dt className="text-muted">Failure reason</dt><dd>{o.failureReason}</dd></div>}
                          {o.lastEmailError && <div><dt className="text-muted">Last email error</dt><dd>{o.lastEmailError}</dd></div>}
                        </dl>
                      </td></tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted">{state.total} orders</span>
            <div className="flex gap-2"><button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span className="px-2 py-1.5">Page {state.page} of {state.pages || 1}</span><button className="btn btn-ghost btn-sm" disabled={page >= state.pages} onClick={() => setPage(page + 1)}>Next</button></div>
          </div>
        </>
      )}
    </div>
  );
}
