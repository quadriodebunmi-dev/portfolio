import { useState } from 'react';
import { api } from '../../services/api.js';
import { IMAGE_ACCEPT, MEDIA_ACCEPT } from '../../utils/media.js';
import Media from '../Media.jsx';

/** One image — or, with `video`, one image or video. */
export default function ImageUploader({ value, onChange, label = 'Image', video = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const noun = video ? 'image or video' : 'image';

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const r = await api.uploadFile(video ? '/admin/uploads/media' : '/admin/uploads/image', file);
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
        {value ? <Media src={value} thumb alt="" className="h-16 w-16 rounded-sm border border-line bg-surface object-contain" /> : <div className="flex h-16 w-16 items-center justify-center rounded-sm border border-dashed border-line text-xs text-muted">None</div>}
        <div className="flex flex-wrap gap-2">
          <label className="btn btn-ghost btn-sm cursor-pointer">
            {busy ? 'Uploading…' : value ? 'Replace' : 'Upload'}
            <input type="file" accept={video ? MEDIA_ACCEPT : IMAGE_ACCEPT} className="sr-only" onChange={pick} disabled={busy} aria-label={`${label}: choose a file`} />
          </label>
          {value && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange('')}>Remove</button>}
        </div>
      </div>
      <input className="input mt-3 text-sm" placeholder={`…or paste an ${noun} URL (https://)`} value={value || ''} onChange={(e) => onChange(e.target.value)} aria-label={`${label} URL`} />
      {video && <p className="help mt-1">Images up to 5 MB; videos (MP4, WebM or MOV) up to 100 MB.</p>}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
