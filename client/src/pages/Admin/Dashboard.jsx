import { Link } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch';
import { State } from '../../components/common';
import { date } from '../../utils/format';

const Panel = ({ title, items, render }) => (
  <section className="card p-5"><h2 className="mb-3 text-xl">{title}</h2>
    {items.length === 0 ? <p className="text-sm text-muted">Nothing yet.</p> : <ul className="space-y-2 text-sm">{items.map((i, n) => <li key={i._id || n} className="flex justify-between gap-3">{render(i)}</li>)}</ul>}
  </section>
);

export default function Dashboard() {
  const res = useFetch('/admin/dashboard');
  const d = res.data;
  const labels = { projects: 'Portfolio projects', videos: 'Uploaded videos', inquiries: 'Inquiries', blogs: 'Published articles', services: 'Services', drafts: 'Draft projects', subscribers: 'Subscribers', views: 'Video views' };
  return (
    <>
      <h1 className="mb-6 text-3xl">Overview</h1>
      <State {...res} onRetry={res.reload}>
        {d && <>
          <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">{Object.entries(labels).map(([k, label]) => <div key={k} className="card flex flex-col-reverse p-5"><dt className="text-sm text-muted">{label}</dt><dd className="font-display text-4xl">{d.counts[k]}</dd></div>)}</dl>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Recent inquiries" items={d.recentInquiries} render={(i) => <><Link to="/admin/inquiries" className="underline">{i.fullName}</Link><span className="text-muted">{i.status}</span></>} />
            <Panel title="Recent projects" items={d.recentProjects} render={(p) => <><Link to="/admin/portfolio" className="underline">{p.title}</Link><span className="text-muted">{p.status}</span></>} />
            <Panel title="Most viewed videos" items={d.topVideos} render={(v) => <><span>{v.title}</span><span className="text-muted">{v.views}</span></>} />
            <Panel title="Activity log" items={d.activity} render={(a) => <><span>{a.adminName} {a.action} {a.entity}: {a.label}</span><span className="shrink-0 text-muted">{date(a.createdAt)}</span></>} />
          </div>
        </>}
      </State>
    </>
  );
}
