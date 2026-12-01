import { useState } from 'react';
import { api } from '../../services/api.js';
import { formatBytes } from '../../utils/format.js';

/** Uploads a private file (e-book / source ZIP / résumé). The file is never publicly addressable. */
export default function FileUploader({ endpoint, accept, current, onUploaded, onRemove, label = 'File' }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      onUploaded(await api.uploadFile(endpoint, file));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {current?.fileName ? <span className="text-sm">{current.fileName}{current.fileSize ? ` · ${formatBytes(current.fileSize)}` : ''}</span> : <span className="text-sm text-muted">No file uploaded</span>}
        <label className="btn btn-ghost btn-sm cursor-pointer">
          {busy ? 'Uploading…' : current?.fileName ? 'Replace file' : 'Upload file'}
          <input type="file" accept={accept} className="sr-only" onChange={pick} disabled={busy} aria-label={`${label}: choose a file`} />
        </label>
        {current?.fileName && onRemove && <button type="button" className="btn btn-ghost btn-sm" onClick={onRemove}>Remove</button>}
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
