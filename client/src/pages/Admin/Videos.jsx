import { useState } from 'react';
import { api, errorText } from '../../services/api';
import { useFetch } from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import { useAuth } from '../../context/AuthContext';
import { Fields } from '../../components/admin/Fields';
import { VideoUploader } from '../../components/admin/Uploaders';
import { VideoModal } from '../../components/video';
import { State } from '../../components/common';

const fields = [
  { name: 'title', label: 'Title', required: true }, { name: 'description', label: 'Description', type: 'textarea' },
  { name: 'category', label: 'Category', type: 'ref', source: { url: '/admin/categories', params: { type: 'video' } } },
  { name: 'tags', label: 'Tags', type: 'lines' }, { name: 'project', label: 'Portfolio project', type: 'ref', source: { url: '/admin/portfolio' } },
  { name: 'thumbnail', label: 'Custom thumbnail', type: 'image' },
  { name: 'duration', label: 'Duration (seconds)', type: 'number' }, { name: 'format', label: 'Format' },
];
const info = (v) => [v.format?.toUpperCase(), v.duration && `${Math.round(v.duration)}s`, v.width && `${v.width}×${v.height}`, v.bytes && `${(v.bytes / 1048576).toFixed(1)} MB`, `${v.views} views`].filter(Boolean).join(' · ');

export default function Videos() {
  const { toast, confirm } = useUI();
  const { admin } = useAuth();
  const [q, setQ] = useState(''); const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [playing, setPlaying] = useState(null);
  const list = useFetch('/admin/videos', { q, page, limit: 12 });

  const save = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(fields.map((f) => [f.name, form[f.name] ?? (f.type === 'lines' ? [] : '')]));
    payload.tags = payload.tags.map((t) => t.trim()).filter(Boolean);
    try { await api.put(`/videos/${form._id}`, payload); toast('Saved'); setForm(null); list.reload(); }
    catch (err) { toast(errorText(err), 'error'); }
  };
  const remove = async (v) => {
    if (!(await confirm(`Delete "${v.title}" and its file?`))) return;
    try { await api.delete(`/videos/${v._id}`); toast('Deleted'); list.reload(); } catch (e) { toast(errorText(e), 'error'); }
  };
  return (
    <>
      <h1 className="mb-6 text-3xl">Videos</h1>
      <div className="card mb-6 p-5"><VideoUploader onUploaded={list.reload} /></div>
      <input type="search" className="input mb-4 max-w-sm" aria-label="Search videos" placeholder="Search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      <State {...list} loading={list.loading && !list.data} onRetry={list.reload} empty={list.data?.items.length === 0 && 'No videos yet.'}>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.data?.items?.map((v) => (
            <li key={v._id} className="card overflow-hidden text-sm">
              {v.thumbnail ? <img src={v.thumbnail} alt="" className="aspect-video w-full object-cover" /> : <div className="aspect-video bg-line" />}
              <div className="space-y-2 p-4">
                <b className="block truncate">{v.title}</b>
                <p className="text-xs text-muted">{info(v)}</p>
                <p className={`text-xs ${v.uploadStatus === 'failed' ? 'text-red-600' : 'text-muted'}`}>Upload: {v.uploadStatus}{v.uploadError && ` (${v.uploadError})`}</p>
                <div className="flex gap-4">
                  {v.url && <button className="underline" onClick={() => setPlaying(v)}>Preview</button>}
                  <button className="underline" onClick={() => setForm({ ...v })}>Edit</button>
                  {admin.role === 'admin' && <button className="text-red-600 underline" onClick={() => remove(v)}>Delete</button>}
                </div>
              </div>
            </li>
          ))}
        </ul>
        {list.data?.pages > 1 && <div className="mt-4 flex items-center gap-3 text-sm"><button className="btn-ghost !py-1" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>{page} / {list.data.pages}<button className="btn-ghost !py-1" disabled={page >= list.data.pages} onClick={() => setPage(page + 1)}>Next</button></div>}
      </State>
      {form && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-paper">
          <form onSubmit={save} className="mx-auto max-w-2xl space-y-5 px-5 py-8">
            <h2 className="text-2xl">Edit video</h2>
            <Fields fields={fields} value={form} onChange={setForm} />
            <VideoUploader replaceId={form._id} onUploaded={(v) => { setForm((f) => ({ ...f, duration: v.duration, format: v.format })); list.reload(); toast('File replaced'); }} />
            <div className="flex gap-2"><button className="btn">Save</button><button type="button" className="btn-ghost" onClick={() => setForm(null)}>Close</button></div>
          </form>
        </div>
      )}
      <VideoModal video={playing} onClose={() => setPlaying(null)} />
    </>
  );
}
