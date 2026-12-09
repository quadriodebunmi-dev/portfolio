import { Link } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch.js';
import { ErrorState, LoadingState } from '../../components/States.jsx';
import { formatNaira, formatDateTime } from '../../utils/format.js';

const Stat = ({ label, value, to }) => (
  <Link to={to} className="card card-hover block p-5 no-underline">
    <p className="text-sm text-muted">{label}</p>
    <p className="mt-1 font-display text-3xl text-ink">{value}</p>
  </Link>
);

export const statusClass = (s) => (s === 'success' || s === 'sent' ? 'badge-ok' : s === 'pending' ? 'badge-warn' : 'badge-bad');

export default function Overview() {
  const { data, loading, error, reload } = useFetch('/admin/dashboard');
  if (loading) return <LoadingState />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const t = data.totals;
  return (
    <div>
      <h2 className="mb-6 text-3xl">Overview</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Projects" value={t.projects} to="/admin/projects" />
        <Stat label="Certificates" value={t.certificates} to="/admin/certificates" />
        <Stat label="Published e-books" value={t.publishedEbooks} to="/admin/ebooks" />
        <Stat label="Published source codes" value={t.publishedSourceCodes} to="/admin/source-codes" />
        <Stat label="Unread messages" value={t.unreadMessages} to="/admin/messages" />
        <Stat label="Successful sales" value={t.successfulSales} to="/admin/orders" />
        <Stat label="Sales total" value={formatNaira(t.salesAmount)} to="/admin/orders" />
        <Stat label="Supporters" value={t.supportCount} to="/admin/supports" />
        <Stat label="Support total" value={formatNaira(t.supportAmount)} to="/admin/supports" />
      </div>
      <h3 className="mb-3 mt-10">Recent orders</h3>
      <div className="overflow-x-auto rounded-md border border-line">
        <table className="table">
          <thead><tr><th scope="col">Date</th><th scope="col">Buyer</th><th scope="col">Amount</th><th scope="col">Payment</th><th scope="col">Email</th></tr></thead>
          <tbody>
            {data.recentOrders.length === 0 && <tr><td colSpan="5" className="text-muted">No orders yet.</td></tr>}
            {data.recentOrders.map((o) => (
              <tr key={o._id}><td>{formatDateTime(o.createdAt)}</td><td>{o.buyerName}<br /><span className="text-muted">{o.buyerEmail}</span></td><td>{formatNaira(o.amount)}</td><td><span className={`badge ${statusClass(o.paymentStatus)}`}>{o.paymentStatus}</span></td><td>{o.paymentStatus === 'success' ? <span className={`badge ${statusClass(o.emailStatus)}`}>{o.emailStatus}</span> : '-'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
