import { useState } from 'react';
import { api } from '../services/api.js';

export default function CheckoutForm({ product }) {
  const [form, setForm] = useState({ buyerName: '', buyerEmail: '', acceptedTerms: false });
  const [error, setError] = useState(null);
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);
  const needsTerms = Boolean(product.licenseTerms);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setFields({});
    setBusy(true);
    try {
      const r = await api.post('/payments/initialize', { productId: product._id, buyerName: form.buyerName, buyerEmail: form.buyerEmail, acceptedTerms: needsTerms ? form.acceptedTerms : undefined });
      window.location.assign(r.authorizationUrl);
    } catch (err) {
      setError(err.message);
      setFields(err.fields || {});
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="card p-6">
      <h2 className="mb-1 text-2xl">Buy now</h2>
      <p className="mb-5 text-sm text-muted">You will pay securely on Paystack. Your download link is emailed after the payment is confirmed.</p>
      <label className="field">
        <span className="label">Full name</span>
        <input className="input" autoComplete="name" required value={form.buyerName} aria-invalid={Boolean(fields.buyerName)} onChange={(e) => setForm({ ...form, buyerName: e.target.value })} />
        {fields.buyerName && <span className="field-error">{fields.buyerName}</span>}
      </label>
      <label className="field">
        <span className="label">Email address</span>
        <input className="input" type="email" autoComplete="email" required value={form.buyerEmail} aria-invalid={Boolean(fields.buyerEmail)} onChange={(e) => setForm({ ...form, buyerEmail: e.target.value })} aria-describedby="email-help" />
        <span id="email-help" className="help">The download link is sent here, so double-check it.</span>
        {fields.buyerEmail && <span className="field-error">{fields.buyerEmail}</span>}
      </label>
      {needsTerms && (
        <label className="mb-4 flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1" checked={form.acceptedTerms} onChange={(e) => setForm({ ...form, acceptedTerms: e.target.checked })} />
          <span>I have read and accept the license terms above.</span>
        </label>
      )}
      {error && <p className="alert alert-error mb-4" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" disabled={busy || (needsTerms && !form.acceptedTerms)}>{busy ? 'Redirecting to Paystack…' : 'Continue to payment'}</button>
    </form>
  );
}
