import { useState } from 'react';
import { api } from '../../services/api.js';

export default function ImageUploader({ value, onChange, label = 'Image' }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const r = await api.uploadFile('/admin/uploads/image', file);
      onChange(r.url);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex items-center gap-4">
        {value ? <img src={value} alt="" className="h-16 w-16 rounded-sm border border-line bg-surface object-contain" /> : <div className="flex h-16 w-16 items-center justify-center rounded-sm border border-dashed border-line text-xs text-muted">None</div>}
        <div className="flex flex-wrap gap-2">
          <label className="btn btn-ghost btn-sm cursor-pointer">
            {busy ? 'Uploading…' : value ? 'Replace' : 'Upload'}
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={pick} disabled={busy} aria-label={`${label}: choose a file`} />
          </label>
          {value && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange('')}>Remove</button>}
        </div>
      </div>
      <input className="input mt-3 text-sm" placeholder="…or paste an image URL (https://)" value={value || ''} onChange={(e) => onChange(e.target.value)} aria-label={`${label} URL`} />
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
