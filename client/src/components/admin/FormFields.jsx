import { useEffect, useState } from 'react';
import { getIn, koboToNaira, nairaToKobo } from '../../utils/format.js';
import ImageUploader from './ImageUploader.jsx';
import FileUploader from './FileUploader.jsx';

/** Naira text input that stores whole kobo. Keeps its own text so typing "12.05" is never rewritten mid-keystroke. */
function PriceInput({ value, onChange, id, invalid, ...rest }) {
  const [text, setText] = useState(koboToNaira(value));
  useEffect(() => {
    if (nairaToKobo(text) !== (value ?? null) && !(text === '' && (value === null || value === undefined))) setText(koboToNaira(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <input id={id} className="input" inputMode="decimal" value={text} aria-invalid={invalid} placeholder="0.00" {...rest}
      onChange={(e) => { setText(e.target.value); onChange(e.target.value === '' ? null : nairaToKobo(e.target.value)); }} />
  );
}

function Repeater({ field, value = [], onChange }) {
  const items = Array.isArray(value) ? value : [];
  const update = (i, k, v) => onChange(items.map((it, idx) => (idx === i ? { ...it, [k]: v } : it)));
  return (
    <div>
      {items.map((it, i) => (
        <div key={i} className="mb-3 rounded-sm border border-line bg-surface p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {field.fields.map((f) => (
              <label key={f.name} className={f.type === 'textarea' ? 'sm:col-span-2' : ''}>
                <span className="mb-1 block text-xs font-medium text-muted">{f.label}</span>
                {f.type === 'textarea' ? <textarea className="input" rows={2} value={it[f.name] || ''} onChange={(e) => update(i, f.name, e.target.value)} /> : <input className="input" value={it[f.name] || ''} onChange={(e) => update(i, f.name, e.target.value)} placeholder={f.placeholder} />}
              </label>
            ))}
          </div>
          <button type="button" className="btn btn-danger btn-sm mt-3" onClick={() => onChange(items.filter((_, idx) => idx !== i))}>Remove</button>
        </div>
      ))}
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange([...items, Object.fromEntries(field.fields.map((f) => [f.name, '']))])}>{field.addLabel || 'Add item'}</button>
    </div>
  );
}

function PriceList({ value = [], onChange }) {
  return (
    <div className="space-y-2">
      {value.map((v, i) => (
        <div key={i} className="flex gap-2">
          <PriceInput value={v} onChange={(k) => onChange(value.map((x, idx) => (idx === i ? k ?? 0 : x)))} aria-label={`Amount ${i + 1} in naira`} />
          <button type="button" className="btn btn-danger btn-sm" onClick={() => onChange(value.filter((_, idx) => idx !== i))}>Remove</button>
        </div>
      ))}
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange([...value, 100000])}>Add amount</button>
    </div>
  );
}

export default function FormFields({ fields, form, setField, setMany, errors = {} }) {
  return fields.map((f) => {
    const id = `f-${f.name.replace(/\./g, '-')}`;
    const value = getIn(form, f.name);
    const err = errors[f.name];
    const common = { id, 'aria-invalid': Boolean(err), 'aria-describedby': f.help ? `${id}-help` : undefined };
    let control;
    switch (f.type) {
      case 'textarea':
        control = <textarea {...common} className="input" rows={f.rows || 5} value={value ?? ''} onChange={(e) => setField(f.name, e.target.value)} />;
        break;
      case 'select':
        control = <select {...common} className="input" value={value ?? ''} onChange={(e) => setField(f.name, e.target.value)}>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
        break;
      case 'checkbox':
        control = <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(value)} onChange={(e) => setField(f.name, e.target.checked)} /><span>{f.checkLabel || f.label}</span></label>;
        break;
      case 'price':
        control = <PriceInput {...common} value={value} invalid={Boolean(err)} onChange={(k) => setField(f.name, k)} />;
        break;
      case 'priceList':
        control = <PriceList value={value} onChange={(v) => setField(f.name, v)} />;
        break;
      case 'number':
        control = <input {...common} className="input" type="number" value={value ?? ''} onChange={(e) => setField(f.name, e.target.value === '' ? null : Number(e.target.value))} />;
        break;
      case 'date':
        control = <input {...common} className="input" type="date" value={value ? String(value).slice(0, 10) : ''} onChange={(e) => setField(f.name, e.target.value || null)} />;
        break;
      case 'tags':
        control = <input {...common} className="input" value={(value || []).join(', ')} onChange={(e) => setField(f.name, e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} />;
        break;
      case 'lines':
        control = <textarea {...common} className="input" rows={f.rows || 5} value={(value || []).join('\n')} onChange={(e) => setField(f.name, e.target.value.split('\n').map((s) => s.trim()).filter(Boolean))} />;
        break;
      case 'image':
        control = <ImageUploader value={value} onChange={(v) => setField(f.name, v)} label={f.label} />;
        break;
      case 'repeater':
        control = <Repeater field={f} value={value} onChange={(v) => setField(f.name, v)} />;
        break;
      case 'productFile':
        control = (
          <FileUploader endpoint="/admin/uploads/product-file" accept=".pdf,.epub,.zip" label={f.label} current={{ fileName: form.fileName, fileSize: form.fileSize }}
            onUploaded={(r) => setMany({ fileStorageKey: r.fileStorageKey, fileName: r.fileName, fileSize: r.fileSize })} />
        );
        break;
      default:
        control = <input {...common} className="input" type={f.type || 'text'} value={value ?? ''} placeholder={f.placeholder} onChange={(e) => setField(f.name, e.target.value)} />;
    }
    const isGroup = ['image', 'repeater', 'productFile', 'priceList', 'checkbox'].includes(f.type);
    const Wrapper = isGroup ? 'div' : 'label';
    return (
      <Wrapper key={f.name} className="field" {...(isGroup ? {} : { htmlFor: id })}>
        {f.type !== 'checkbox' && <span className="label">{f.label}{f.required && <span className="text-primary"> *</span>}</span>}
        {control}
        {f.help && <span id={`${id}-help`} className="help block">{f.help}</span>}
        {err && <span className="field-error block" role="alert">{err}</span>}
      </Wrapper>
    );
  });
}
