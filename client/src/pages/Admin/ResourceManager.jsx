import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { setIn, formatNaira } from '../../utils/format.js';
import FormFields from '../../components/admin/FormFields.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import Media from '../../components/Media.jsx';
import { LoadingState, ErrorState, EmptyState } from '../../components/States.jsx';

const statusBadge = (s) => (s === 'published' || s === 'approved' ? 'badge-ok' : s === 'archived' ? 'badge-bad' : 'badge-warn');

function Cell({ col, item }) {
  const v = item[col.key];
  if (col.type === 'image') return v ? <Media src={v} thumb alt="" className="h-10 w-10 rounded-sm border border-line bg-surface object-contain" /> : <span className="text-muted">-</span>;
  if (col.type === 'bool') return v ? 'Yes' : 'No';
  if (col.type === 'status') return <span className={`badge ${statusBadge(v)}`}>{v}</span>;
  if (col.type === 'price') return formatNaira(v);
  return v || <span className="text-muted">-</span>;
}

export default function ResourceManager({ config }) {
  const [state, setState] = useState({ loading: true, items: [], error: null });
  const [editing, setEditing] = useState(null); // null | { id?: string, form }
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const r = await api.get(`/admin/${config.path}`);
      setState({ loading: false, items: r.items, error: null });
    } catch (error) {
      setState({ loading: false, items: [], error });
    }
  }, [config.path]);

  useEffect(() => {
    setEditing(null);
    setMessage(null);
    load();
  }, [load]);

  const flash = (type, text) => setMessage({ type, text });

  async function openEdit(item) {
    setErrors({});
    const full = await api.get(`/admin/${config.path}/${item._id}`).then((r) => r.item).catch(() => item);
    setEditing({ id: item._id, form: { ...config.defaults, ...full } });
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const body = { ...editing.form };
      delete body._id; delete body.__v; delete body.createdAt; delete body.updatedAt; delete body.type; delete body.slug_;
      if (!body.slug) delete body.slug;
      if (editing.id) await api.patch(`/admin/${config.path}/${editing.id}`, body);
      else await api.post(`/admin/${config.path}`, body);
      flash('ok', `${config.singular[0].toUpperCase()}${config.singular.slice(1)} saved.`);
      setEditing(null);
      load();
    } catch (err) {
      setErrors(err.fields || {});
      flash('error', err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    try {
      await api.del(`/admin/${config.path}/${toDelete._id}`);
      flash('ok', 'Deleted.');
      load();
    } catch (err) {
      flash('error', err.message);
    } finally {
      setToDelete(null);
    }
  }

  async function toggle(item) {
    const t = config.toggle;
    try {
      await api.patch(`/admin/${config.path}/${item._id}`, { [t.key]: item[t.key] === t.on ? t.off : t.on });
      load();
    } catch (err) {
      flash('error', err.message);
    }
  }

  async function move(index, dir) {
    const items = [...state.items];
    const j = index + dir;
    if (j < 0 || j >= items.length) return;
    [items[index], items[j]] = [items[j], items[index]];
    setState((s) => ({ ...s, items }));
    try {
      await api.put(`/admin/${config.path}/reorder`, { ids: items.map((i) => i._id) });
    } catch (err) {
      flash('error', err.message);
      load();
    }
  }

  if (editing) {
    return (
      <form onSubmit={save} noValidate className="max-w-3xl">
        <h2 className="mb-6 text-3xl">{editing.id ? `Edit ${config.singular}` : `New ${config.singular}`}</h2>
        <FormFields fields={config.fields} form={editing.form} errors={errors}
          setField={(n, v) => setEditing((s) => ({ ...s, form: setIn(s.form, n, v) }))}
          setMany={(p) => setEditing((s) => ({ ...s, form: { ...s.form, ...p } }))} />
        {message?.type === 'error' && <p className="alert alert-error mb-4" role="alert">{message.text}</p>}
        <div className="flex gap-3">
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setMessage(null); }}>Cancel</button>
        </div>
      </form>
    );
  }

  const { items, loading, error } = state;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl">{config.title}</h2>
        <button className="btn btn-primary" onClick={() => { setErrors({}); setMessage(null); setEditing({ form: { ...config.defaults } }); }}>Add {config.singular}</button>
      </div>
      {message && <p className={`alert mb-4 ${message.type === 'ok' ? 'alert-ok' : 'alert-error'}`} role="status">{message.text}</p>}
      {loading ? <LoadingState /> : error ? <ErrorState error={error} onRetry={load} /> : items.length === 0 ? <EmptyState title={`No ${config.title.toLowerCase()} yet`}>Use “Add {config.singular}” to create the first one.</EmptyState> : (
        <div className="overflow-x-auto rounded-md border border-line">
          <table className="table">
            <thead><tr>{config.columns.map((c) => <th key={c.key} scope="col">{c.label}</th>)}<th scope="col" className="text-right">Actions</th></tr></thead>
            <tbody>
              {items.map((item, i) => (
                <tr key={item._id}>
                  {config.columns.map((c) => <td key={c.key}><Cell col={c} item={item} /></td>)}
                  <td>
                    <div className="flex flex-wrap justify-end gap-2">
                      {config.reorder && (
                        <>
                          <button className="btn btn-ghost btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${item.title || item.name} up`}>Up</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Move ${item.title || item.name} down`}>Down</button>
                        </>
                      )}
                      {config.toggle && <button className="btn btn-ghost btn-sm" onClick={() => toggle(item)}>{config.toggle.label ? config.toggle.label[item[config.toggle.key] === config.toggle.on ? 1 : 0] : item[config.toggle.key] ? 'Hide' : 'Show'}</button>}
                      <button className="btn btn-ghost btn-sm" onClick={() => openEdit(item)}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => setToDelete(item)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog open={Boolean(toDelete)} title={`Delete ${config.singular}?`} onConfirm={remove} onCancel={() => setToDelete(null)}>
        “{toDelete?.title || toDelete?.name}” will be removed permanently.
      </ConfirmDialog>
    </div>
  );
}
