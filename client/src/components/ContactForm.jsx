import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api.js';

export default function ContactForm() {
  const [params] = useSearchParams();
  const startedAt = useRef(Date.now());
  const [form, setForm] = useState({ name: '', email: '', subject: params.get('subject') || '', message: '', website: '' });
  const [status, setStatus] = useState({ state: 'idle' });
  const [fields, setFields] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setStatus({ state: 'sending' });
    setFields({});
    try {
      await api.post('/contact', { ...form, startedAt: startedAt.current });
      setStatus({ state: 'sent' });
      setForm({ name: '', email: '', subject: '', message: '', website: '' });
    } catch (err) {
      setFields(err.fields || {});
      setStatus({ state: 'error', message: err.message });
    }
  }

  if (status.state === 'sent') {
    return <div className="alert alert-ok" role="status"><p className="font-medium">Message sent.</p><p>Thank you. I will reply to the email address you provided.</p></div>;
  }

  const Field = ({ k, label, type = 'text', area, auto }) => (
    <label className="field">
      <span className="label">{label}</span>
      {area ? <textarea className="input" rows={6} value={form[k]} onChange={set(k)} aria-invalid={Boolean(fields[k])} required /> : <input className="input" type={type} autoComplete={auto} value={form[k]} onChange={set(k)} aria-invalid={Boolean(fields[k])} required />}
      {fields[k] && <span className="field-error">{fields[k]}</span>}
    </label>
  );

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid gap-x-5 sm:grid-cols-2">
        {Field({ k: 'name', label: 'Name', auto: 'name' })}
        {Field({ k: 'email', label: 'Email', type: 'email', auto: 'email' })}
      </div>
      {Field({ k: 'subject', label: 'Subject' })}
      {Field({ k: 'message', label: 'Message', area: true })}
      {/* Honeypot: hidden from people, tempting to bots */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', height: 0, overflow: 'hidden' }}>
        <label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} /></label>
      </div>
      {status.state === 'error' && <p className="alert alert-error mb-4" role="alert">{status.message}</p>}
      <button className="btn btn-primary" disabled={status.state === 'sending'}>{status.state === 'sending' ? 'Sending…' : 'Send message'}</button>
    </form>
  );
}
