import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { ImageField, VideoUploader } from './Uploaders';
import RichText from './RichText';

const move = (list, i, d) => { const n = [...list]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; };
const RowTools = ({ i, list, onChange }) => (
  <div className="flex shrink-0 gap-1">
    <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => onChange(move(list, i, -1))} className="p-1 disabled:opacity-30"><ArrowUp size={15} /></button>
    <button type="button" aria-label="Move down" disabled={i === list.length - 1} onClick={() => onChange(move(list, i, 1))} className="p-1 disabled:opacity-30"><ArrowDown size={15} /></button>
    <button type="button" aria-label="Remove" onClick={() => onChange(list.filter((_, x) => x !== i))} className="p-1"><Trash2 size={15} /></button>
  </div>
);

export function useOptions(source) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    if (source) api.get(source.url, { params: { limit: 100, ...source.params } }).then((r) => setItems(r.data.items)).catch(() => {});
  }, [source?.url, source?.params?.type]);
  return items;
}

function RefSelect({ field, value, onChange }) {
  const items = useOptions(field.source);
  return (
    <select className="input" value={value || ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">None</option>{items.map((o) => <option key={o._id} value={o._id}>{o.title || o.name}</option>)}
    </select>
  );
}

function VideoPicker({ value = [], onChange }) {
  const [known, setKnown] = useState([]);
  const load = () => api.get('/admin/videos', { params: { limit: 100 } }).then((r) => setKnown(r.data.items)).catch(() => {});
  useEffect(() => { load(); }, []);
  const [pending, setPending] = useState([]);
  useEffect(() => { if (pending.length) { onChange([...value, ...pending.filter((id) => !value.includes(id))]); setPending([]); } }, [pending]);
  const name = (id) => known.find((v) => v._id === id)?.title || 'Video';
  return (
    <div className="space-y-3">
      <ul className="space-y-1">{value.map((id, i) => <li key={id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm">{name(id)}<RowTools i={i} list={value} onChange={onChange} /></li>)}</ul>
      <select className="input" value="" aria-label="Add an existing video" onChange={(e) => e.target.value && onChange([...value, e.target.value])}>
        <option value="">Add an existing video…</option>{known.filter((v) => !value.includes(v._id)).map((v) => <option key={v._id} value={v._id}>{v.title}</option>)}
      </select>
      <VideoUploader onUploaded={(v) => { setKnown((k) => [v, ...k]); setPending((p) => [...p, v._id]); }} />
    </div>
  );
}

function Repeater({ field, value = [], onChange }) {
  const set = (i, item) => onChange(value.map((v, x) => (x === i ? item : v)));
  return (
    <div className="space-y-3">
      {value.map((item, i) => (
        <div key={i} className="rounded-xl border border-line p-3">
          <div className="flex justify-end"><RowTools i={i} list={value} onChange={onChange} /></div>
          <Fields fields={field.fields} value={item} onChange={(next) => set(i, next)} />
        </div>
      ))}
      <button type="button" className="btn-ghost !py-2" onClick={() => onChange([...value, {}])}>Add item</button>
    </div>
  );
}

const toLocal = (iso) => { if (!iso) return ''; const d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

function Control({ field, value, onChange }) {
  const text = (type) => <input className="input" type={type} required={field.required} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  switch (field.type) {
    case 'textarea': return <textarea className="input" rows={field.rows || 4} required={field.required} value={value || ''} onChange={(e) => onChange(e.target.value)} />;
    case 'number': return text('number');
    case 'date': return <input className="input" type="date" value={value ? String(value).slice(0, 10) : ''} onChange={(e) => onChange(e.target.value)} />;
    case 'datetime': return <input className="input" type="datetime-local" value={toLocal(value)} onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : '')} />;
    case 'bool': return <input type="checkbox" className="h-5 w-5" checked={!!value} onChange={(e) => onChange(e.target.checked)} />;
    case 'select': return <select className="input" value={value ?? field.options[0]} onChange={(e) => onChange(e.target.value)}>{field.options.map((o) => <option key={o}>{o}</option>)}</select>;
    case 'lines': return <textarea className="input" rows="4" placeholder="One per line" value={(value || []).join('\n')} onChange={(e) => onChange(e.target.value.split('\n'))} />;
    case 'image': return <ImageField value={value} onChange={onChange} />;
    case 'richtext': return <RichText value={value} onChange={onChange} />;
    case 'ref': return <RefSelect field={field} value={value} onChange={onChange} />;
    case 'videos': return <VideoPicker value={value} onChange={onChange} />;
    case 'repeater': return <Repeater field={field} value={value} onChange={onChange} />;
    case 'group': return <div className="rounded-xl border border-line p-3"><Fields fields={field.fields} value={value || {}} onChange={onChange} /></div>;
    default: return text(field.type || 'text');
  }
}

export function Fields({ fields, value, onChange }) {
  return (
    <div className="space-y-4">
      {fields.map((f) => {
        const Tag = ['text', 'textarea', 'number', 'date', 'datetime', 'select', 'ref', 'bool', 'lines', 'email', undefined].includes(f.type) ? 'label' : 'div';
        return (
          <Tag key={f.name} className="block text-sm">
            <span className="mb-1 block font-medium">{f.label}{f.required && ' *'}</span>
            <Control field={f} value={value?.[f.name]} onChange={(v) => onChange({ ...value, [f.name]: v })} />
            {f.hint && <span className="mt-1 block text-xs text-muted">{f.hint}</span>}
          </Tag>
        );
      })}
    </div>
  );
}
