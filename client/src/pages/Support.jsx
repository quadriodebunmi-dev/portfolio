import { useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import { ErrorState, LoadingState } from '../components/States.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { api } from '../services/api.js';
import { useSeo } from '../hooks/useSeo.js';
import { formatNaira, nairaToKobo } from '../utils/format.js';

export default function Support() {
  useSeo({ title: 'Support me', description: 'Support my work with a one-time payment.' });
  const { settings, loading, error } = useSite();
  const [amount, setAmount] = useState(null);
  const [custom, setCustom] = useState('');
  const [form, setForm] = useState({ supporterName: '', supporterEmail: '', message: '' });
  const [err, setErr] = useState(null);
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);

  if (loading) return <LoadingState />;
  if (error) return <div className="page"><ErrorState error={error} /></div>;
  const s = settings.support;
  const chosen = custom ? nairaToKobo(custom) : amount;

  async function submit(e) {
    e.preventDefault();
    setErr(null);
    setFields({});
    if (!chosen) return setErr('Choose or enter an amount.');
    setBusy(true);
    try {
      const r = await api.post('/support/initialize', { amount: chosen, ...form });
      window.location.assign(r.authorizationUrl);
    } catch (x) {
      setErr(x.message);
      setFields(x.fields || {});
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Support me">A one-time payment that helps me keep building and sharing.</PageHeader>
      <div className="page section grid gap-12 lg:grid-cols-[1fr_1fr]">
        <div>
          <p className="rich prose-measure text-lg">{s.message}</p>
          <p className="mt-6 text-sm text-muted">Supporting is a thank-you payment. It does not include a product or download.</p>
        </div>
        {!s.enabled ? (
          <div className="alert alert-info">Support payments are not open right now.</div>
        ) : (
          <form onSubmit={submit} noValidate className="card p-6">
            <fieldset className="mb-5">
              <legend className="mb-2 text-sm font-medium">Amount</legend>
              <div className="grid grid-cols-3 gap-2">
                {s.suggestedAmounts.map((a) => (
                  <button key={a} type="button" aria-pressed={!custom && amount === a} onClick={() => { setAmount(a); setCustom(''); }} className={`btn btn-sm ${!custom && amount === a ? 'btn-primary' : 'btn-ghost'}`}>{formatNaira(a)}</button>
                ))}
              </div>
              {s.allowCustom && (
                <label className="mt-3 block">
                  <span className="mb-1.5 block text-sm">Or enter your own amount (NGN)</span>
                  <input className="input" inputMode="decimal" value={custom} onChange={(e) => { setCustom(e.target.value); setAmount(null); }} placeholder={`${s.minAmount / 100} or more`} />
                </label>
              )}
              {fields.amount && <p className="field-error">{fields.amount}</p>}
            </fieldset>
            <label className="field"><span className="label">Your name</span><input className="input" autoComplete="name" value={form.supporterName} onChange={(e) => setForm({ ...form, supporterName: e.target.value })} aria-invalid={Boolean(fields.supporterName)} />{fields.supporterName && <span className="field-error">{fields.supporterName}</span>}</label>
            <label className="field"><span className="label">Email address</span><input className="input" type="email" autoComplete="email" value={form.supporterEmail} onChange={(e) => setForm({ ...form, supporterEmail: e.target.value })} aria-invalid={Boolean(fields.supporterEmail)} />{fields.supporterEmail && <span className="field-error">{fields.supporterEmail}</span>}</label>
            <label className="field"><span className="label">Message (optional)</span><textarea className="input" rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
            {err && <p className="alert alert-error mb-4" role="alert">{err}</p>}
            <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Redirecting to Paystack…' : chosen ? `Support with ${formatNaira(chosen)}` : 'Continue to payment'}</button>
          </form>
        )}
      </div>
    </>
  );
}
