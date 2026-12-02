import { useState } from 'react';
import { api } from '../../services/api.js';

/** Multiple images: upload several at once, add by URL, reorder and remove. */
export default function GalleryUploader({ value, onChange, label = 'Gallery' }) {
  const images = Array.isArray(value) ? value : [];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [url, setUrl] = useState('');

  async function pick(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    setError(null);
    const added = [];
    try {
      for (const file of files) {
        const r = await api.uploadFile('/admin/uploads/image', file);
        added.push(r.url);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      if (added.length) onChange([...images, ...added]);
      setBusy(false);
    }
  }

  const move = (i, step) => {
    const j = i + step;
    if (j < 0 || j >= images.length) return;
    const next = [...images];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  function addUrl() {
    const v = url.trim();
    if (!v) return;
    onChange([...images, v]);
    setUrl('');
  }

  return (
    <div>
      {images.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((src, i) => (
            <li key={`${src}-${i}`} className="rounded-sm border border-line bg-surface p-2">
              <img src={src} alt="" className="aspect-[4/3] w-full rounded-sm object-cover" />
              <div className="mt-2 flex gap-1">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move image ${i + 1} earlier`}>←</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label={`Move image ${i + 1} later`}>→</button>
                <button type="button" className="btn btn-danger btn-sm ml-auto" onClick={() => onChange(images.filter((_, idx) => idx !== i))} aria-label={`Remove image ${i + 1}`}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <label className="btn btn-ghost btn-sm cursor-pointer">
        {busy ? 'Uploading…' : 'Upload images'}
        <input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={pick} disabled={busy} aria-label={`${label}: choose files`} />
      </label>
      <div className="mt-3 flex gap-2">
        <input className="input text-sm" placeholder="…or paste an image URL (https://)" value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addUrl(); } }} aria-label={`${label} image URL`} />
        <button type="button" className="btn btn-ghost btn-sm" onClick={addUrl}>Add</button>
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
