import { useState } from 'react';
import { api } from '../../services/api.js';
import { IMAGE_ACCEPT, MEDIA_ACCEPT } from '../../utils/media.js';
import Media from '../Media.jsx';

/** Multiple images (or images and videos, with `video`): upload several at once, add by URL, reorder and remove. */
export default function GalleryUploader({ value, onChange, label = 'Gallery', video = false }) {
  const items = Array.isArray(value) ? value : [];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [url, setUrl] = useState('');
  const noun = video ? 'image or video' : 'image';

  async function pick(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    setError(null);
    const added = [];
    try {
      for (const file of files) {
        const r = await api.uploadFile(video ? '/admin/uploads/media' : '/admin/uploads/image', file);
        added.push(r.url);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      if (added.length) onChange([...items, ...added]);
      setBusy(false);
    }
  }

  const move = (i, step) => {
    const j = i + step;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  function addUrl() {
    const v = url.trim();
    if (!v) return;
    onChange([...items, v]);
    setUrl('');
  }

  return (
    <div>
      {items.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((src, i) => (
            <li key={`${src}-${i}`} className="rounded-sm border border-line bg-surface p-2">
              <Media src={src} thumb alt="" className="aspect-[4/3] w-full rounded-sm object-cover" />
              <div className="mt-2 flex gap-1">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move item ${i + 1} earlier`}>←</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Move item ${i + 1} later`}>→</button>
                <button type="button" className="btn btn-danger btn-sm ml-auto" onClick={() => onChange(items.filter((_, idx) => idx !== i))} aria-label={`Remove item ${i + 1}`}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <label className="btn btn-ghost btn-sm cursor-pointer">
        {busy ? 'Uploading…' : video ? 'Upload images or videos' : 'Upload images'}
        <input type="file" multiple accept={video ? MEDIA_ACCEPT : IMAGE_ACCEPT} className="sr-only" onChange={pick} disabled={busy} aria-label={`${label}: choose files`} />
      </label>
      <div className="mt-3 flex gap-2">
        <input className="input text-sm" placeholder={`…or paste an ${noun} URL (https://)`} value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addUrl(); } }} aria-label={`${label} URL`} />
        <button type="button" className="btn btn-ghost btn-sm" onClick={addUrl}>Add</button>
      </div>
      {video && <p className="help mt-1">Images up to 5 MB; videos (MP4, WebM or MOV) up to 100 MB each.</p>}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
