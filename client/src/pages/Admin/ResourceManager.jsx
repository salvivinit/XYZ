import { useState } from 'react';
import { api, errorText } from '../../services/api';
import { useFetch } from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import { useAuth } from '../../context/AuthContext';
import { Fields } from '../../components/admin/Fields';
import { State } from '../../components/common';
import { date } from '../../utils/format';

const toForm = (doc) => ({ ...doc,
  category: doc.category?._id || doc.category,
  videos: doc.videos?.map((v) => v._id || v) });
const toPayload = (fields, form) => Object.fromEntries(fields.filter((f) => form[f.name] !== undefined).map((f) => {
  let v = form[f.name];
  if (f.type === 'lines') v = v.map((s) => s.trim()).filter(Boolean);
  return [f.name, v];
}));
const defaults = (fields) => Object.fromEntries(fields.filter((f) => f.type === 'select').map((f) => [f.name, f.options[0]]));

function Editor({ name, config, id, initial, onClose }) {
  const { toast, confirm } = useUI();
  const [form, setForm] = useState(initial);
  const [docId, setDocId] = useState(id);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState(null);
  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setErrors(null);
    try {
      const payload = toPayload(config.fields, form);
      const { data } = docId ? await api.put(`/${name}/${docId}`, payload) : await api.post(`/${name}`, payload);
      setDocId(data._id); setDirty(false); toast('Saved');
      if (!config.preview) onClose();
    } catch (err) { setErrors(err.response?.data?.details); toast(errorText(err), 'error'); }
    setSaving(false);
  };
  const close = async () => { if (!dirty || (await confirm('Discard unsaved changes?'))) onClose(); };
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-paper">
      <form onSubmit={save} className="mx-auto max-w-3xl px-5 pb-10">
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper py-4">
          <h2 className="text-2xl">{docId ? 'Edit' : 'New'}: {config.label}</h2>
          <div className="flex gap-2">
            {config.preview && docId && !dirty && <a className="btn-ghost !py-2" href={`/admin/preview/${docId}`} target="_blank" rel="noreferrer">Preview</a>}
            <button type="button" className="btn-ghost !py-2" onClick={close}>Close</button>
            <button className="btn !py-2" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </div>
        {errors && <ul role="alert" className="mt-4 rounded-xl border border-red-500 p-3 text-sm text-red-600">{Object.entries(errors).map(([k, v]) => <li key={k}>{k}: {v}</li>)}</ul>}
        <div className="pt-6"><Fields fields={config.fields} value={form} onChange={(v) => { setForm(v); setDirty(true); }} /></div>
      </form>
    </div>
  );
}

export default function ResourceManager({ name, config }) {
  const { toast, confirm } = useUI();
  const { admin } = useAuth();
  const [q, setQ] = useState(''); const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const list = useFetch(`/admin/${name}`, { q, page });

  const open = async (id) => {
    try { setEditing({ id, initial: id ? toForm((await api.get(`/admin/${name}/${id}`)).data) : defaults(config.fields) }); }
    catch (e) { toast(errorText(e), 'error'); }
  };
  const remove = async (item) => {
    if (!(await confirm(`Delete "${item[config.columns[0]]}"? This cannot be undone.`))) return;
    try { await api.delete(`/${name}/${item._id}`); toast('Deleted'); list.reload(); } catch (e) { toast(errorText(e), 'error'); }
  };
  const cell = (item, col) => (col === 'publishedAt' ? date(item[col]) : item[col]);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">{config.label}</h1><button className="btn !py-2" onClick={() => open(null)}>Add new</button></div>
      <input type="search" className="input mb-4 max-w-sm" aria-label="Search" placeholder="Search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      <State {...list} loading={list.loading && !list.data} onRetry={list.reload} empty={list.data?.items.length === 0 && 'Nothing here yet.'}>
        <ul className="card divide-y divide-line">
          {list.data?.items?.map((item) => (
            <li key={item._id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
              <b className="min-w-40 flex-1">{cell(item, config.columns[0])}</b>
              {config.columns.slice(1).map((c) => <span key={c} className="text-muted">{cell(item, c)}</span>)}
              <button className="underline" onClick={() => open(item._id)}>Edit</button>
              {admin.role === 'admin' && <button className="text-red-600 underline" onClick={() => remove(item)}>Delete</button>}
            </li>
          ))}
        </ul>
        {list.data?.pages > 1 && <div className="mt-4 flex items-center gap-3 text-sm"><button className="btn-ghost !py-1" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>{page} / {list.data.pages}<button className="btn-ghost !py-1" disabled={page >= list.data.pages} onClick={() => setPage(page + 1)}>Next</button></div>}
      </State>
      {editing && <Editor name={name} config={config} {...editing} onClose={() => { setEditing(null); list.reload(); }} />}
    </>
  );
}
