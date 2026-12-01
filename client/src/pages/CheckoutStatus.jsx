import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../services/api.js';
import { useSeo } from '../hooks/useSeo.js';
import { formatNaira } from '../utils/format.js';

export default function CheckoutStatus() {
  useSeo({ title: 'Payment status', noindex: true });
  const [params] = useSearchParams();
  const reference = params.get('reference') || params.get('trxref') || '';
  const kind = reference.toUpperCase().startsWith('SUP-') ? 'support' : 'order';
  const [state, setState] = useState({ loading: true });
  const tries = useRef(0);

  useEffect(() => {
    if (!reference) return setState({ loading: false, error: 'No payment reference was provided.' });
    let alive = true;
    let timer;
    async function check() {
      try {
        // Never trust the redirect: the server asks Paystack and confirms the amount before reporting success.
        const r = await api.get(kind === 'support' ? `/support/verify/${encodeURIComponent(reference)}` : `/payments/verify/${encodeURIComponent(reference)}`);
        if (!alive) return;
        setState({ loading: false, result: r });
        if (r.status === 'pending' && tries.current++ < 6) timer = setTimeout(check, 4000);
        else if (r.status === 'success' && r.emailStatus && r.emailStatus !== 'sent' && tries.current++ < 4) timer = setTimeout(check, 4000);
      } catch (e) {
        if (alive) setState({ loading: false, error: e.message });
      }
    }
    check();
    return () => { alive = false; clearTimeout(timer); };
  }, [reference, kind]);

  const r = state.result;
  return (
    <div className="page section">
      <div className="mx-auto max-w-xl">
        {state.loading && <p role="status" className="text-muted">Confirming your payment…</p>}
        {state.error && <div className="alert alert-error" role="alert">{state.error}</div>}
        {r?.status === 'success' && kind === 'order' && <OrderSuccess r={r} reference={reference} />}
        {r?.status === 'success' && kind === 'support' && (
          <div role="status"><h1 style={{ fontSize: '2.5rem' }}>Thank you, {r.name}.</h1><p className="mt-4 text-lg">Your support of {formatNaira(r.amount)} was received. A thank-you email is on its way.</p></div>
        )}
        {r?.status === 'pending' && <div role="status"><h1 style={{ fontSize: '2.25rem' }}>Waiting for confirmation</h1><p className="mt-4">We have not received confirmation from Paystack yet. This page will keep checking. If you have already paid, you can safely leave and come back to this link.</p></div>}
        {(r?.status === 'failed' || r?.status === 'cancelled') && (
          <div role="alert"><h1 style={{ fontSize: '2.25rem' }}>Payment not completed</h1><p className="mt-4">{r.status === 'cancelled' ? 'The payment was cancelled or abandoned.' : 'The payment did not go through.'} You have not been charged for this order. You can try again.</p><Link to={kind === 'support' ? '/support' : '/ebooks'} className="btn btn-primary mt-6">Try again</Link></div>
        )}
        <p className="mt-10 text-sm text-muted">Reference: {reference}</p>
      </div>
    </div>
  );
}

function OrderSuccess({ r, reference }) {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  async function resend(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const x = await api.post('/payments/resend', { reference, email });
      setMsg({ ok: true, text: x.message });
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <h1 style={{ fontSize: '2.5rem' }}>Payment confirmed</h1>
      <p className="mt-4 text-lg">Thank you for buying {r.items.join(', ')}.</p>
      {r.emailStatus === 'sent' ? <p className="alert alert-ok mt-6">Your download link was emailed to {r.email}. It expires, so download soon.</p> : <p className="alert alert-info mt-6">We are sending your download email to {r.email}. It usually arrives within a minute.</p>}
      <form onSubmit={resend} className="mt-10 border-t border-line pt-8">
        <h2 className="text-2xl">Did not get the email?</h2>
        <p className="mt-2 text-muted">Check your spam folder, or enter the email you used and we will send a fresh link.</p>
        <label className="field mt-4"><span className="label">Email used for the purchase</span><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <button className="btn btn-ghost" disabled={busy}>{busy ? 'Sending…' : 'Send a new link'}</button>
        {msg && <p className={`alert mt-4 ${msg.ok ? 'alert-ok' : 'alert-error'}`} role="status">{msg.text}</p>}
      </form>
    </div>
  );
}
