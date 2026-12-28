import { useState } from 'react';
import { api, errorText } from '../../services/api';
import { useFetch } from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import { useAuth } from '../../context/AuthContext';
import { State } from '../../components/common';
import { date } from '../../utils/format';

const statuses = ['pending', 'contacted', 'converted', 'rejected'];

export default function Inquiries() {
  const { toast, confirm } = useUI();
  const { admin } = useAuth();
  const [q, setQ] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1);
  const [item, setItem] = useState(null);
  const list = useFetch('/inquiries', { q, status, page });
  const save = async () => {
    try { await api.put(`/inquiries/${item._id}`, { status: item.status, notes: item.notes || '' }); toast('Saved'); setItem(null); list.reload(); }
    catch (e) { toast(errorText(e), 'error'); }
  };
  const remove = async () => {
    if (!(await confirm('Delete this inquiry permanently?'))) return;
    try { await api.delete(`/inquiries/${item._id}`); toast('Deleted'); setItem(null); list.reload(); } catch (e) { toast(errorText(e), 'error'); }
  };
  const exportUrl = `${api.defaults.baseURL}/inquiries/export?${new URLSearchParams({ q, status })}`;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Inquiries</h1>
        <div className="flex gap-2"><a className="btn-ghost !py-2" href={exportUrl}>Export CSV</a><a className="btn-ghost !py-2" href={`${api.defaults.baseURL}/admin/subscribers/export`}>Export subscribers</a></div></div>
      <div className="mb-4 flex flex-wrap gap-3">
        <input type="search" className="input max-w-sm" aria-label="Search inquiries" placeholder="Search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select className="input max-w-48" aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      <State {...list} loading={list.loading && !list.data} onRetry={list.reload} empty={list.data?.items.length === 0 && 'No inquiries found.'}>
        <ul className="card divide-y divide-line">
          {list.data?.items?.map((i) => (
            <li key={i._id}><button className="flex w-full flex-wrap gap-3 p-4 text-left text-sm" onClick={() => setItem(i)}>
              <b className="min-w-40 flex-1">{i.fullName}</b><span className="text-muted">{i.email}</span><span>{i.status}</span><span className="text-muted">{date(i.createdAt)}</span>
            </button></li>
          ))}
        </ul>
        {list.data?.pages > 1 && <div className="mt-4 flex items-center gap-3 text-sm"><button className="btn-ghost !py-1" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>{page} / {list.data.pages}<button className="btn-ghost !py-1" disabled={page >= list.data.pages} onClick={() => setPage(page + 1)}>Next</button></div>}
      </State>
      {item && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-paper">
          <div className="mx-auto max-w-2xl space-y-4 px-5 py-8">
            <h2 className="text-2xl">{item.fullName}</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              {[['Company', item.company], ['Email', item.email], ['Phone', item.phone], ['Website', item.website], ['Services', item.services?.join(', ')], ['Budget', item.budget], ['Prefers', item.contactMethod], ['Received', date(item.createdAt)]].map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="break-all">{v || '—'}</dd></div>)}
            </dl>
            <p className="card whitespace-pre-line p-4">{item.details}</p>
            <label className="block text-sm">Status<select className="input mt-1" value={item.status} onChange={(e) => setItem({ ...item, status: e.target.value })}>{statuses.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="block text-sm">Internal notes<textarea className="input mt-1" rows="5" value={item.notes || ''} onChange={(e) => setItem({ ...item, notes: e.target.value })} /></label>
            <div className="flex flex-wrap gap-2"><button className="btn" onClick={save}>Save</button><button className="btn-ghost" onClick={() => setItem(null)}>Close</button>{admin.role === 'admin' && <button className="btn-ghost text-red-600" onClick={remove}>Delete</button>}</div>
          </div>
        </div>
      )}
    </>
  );
}
