import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHead, Seo, State } from '../../components/common';
import { ProjectGrid } from '../../components/portfolio';
import { useFetch } from '../../hooks/useFetch';

export default function Portfolio() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [limit, setLimit] = useState(9);
  const set = (key, value) => {
    setLimit(9);
    setParams((p) => { const n = new URLSearchParams(p); value ? n.set(key, value) : n.delete(key); return n; }, { replace: true });
  };
  useEffect(() => { if (q !== (params.get('q') || '')) { const t = setTimeout(() => set('q', q), 350); return () => clearTimeout(t); } return undefined; }, [q]);

  const filters = Object.fromEntries(params);
  const list = useFetch('/portfolio', { ...filters, limit });
  const categories = useFetch('/categories', { type: 'portfolio', limit: 100 });
  const industries = useFetch('/portfolio/industries');
  const chip = (active) => `rounded-full border px-4 py-2 text-sm ${active ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink'}`;

  return (
    <>
      <Seo title="Work" description="Browse our UGC video projects by category and industry." />
      <PageHead eyebrow="Portfolio" title="Work made to be watched" />
      <section className="wrap pb-24">
        <div className="mb-10 space-y-4">
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr_auto]">
            <input className="input" type="search" aria-label="Search projects" placeholder="Search projects" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="input" aria-label="Industry" value={filters.industry || ''} onChange={(e) => set('industry', e.target.value)}>
              <option value="">All industries</option>{(Array.isArray(industries.data) ? industries.data : []).map((i) => <option key={i}>{i}</option>)}
            </select>
            <button className={chip(filters.featured)} aria-pressed={!!filters.featured} onClick={() => set('featured', filters.featured ? '' : '1')}>Featured only</button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={chip(!filters.category)} onClick={() => set('category', '')}>All</button>
            {(Array.isArray(categories.data?.items) ? categories.data.items : []).map((c) => <button key={c._id} className={chip(filters.category === c.slug)} onClick={() => set('category', c.slug)}>{c.name}</button>)}
          </div>
        </div>
        <State {...list} loading={list.loading && !list.data} onRetry={list.reload} empty={Array.isArray(list.data?.items) && list.data.items.length === 0 && 'No projects match these filters.'}>
          <ProjectGrid projects={list.data?.items || []} />
          {list.data?.total > limit && limit < 100 && <div className="mt-14 text-center"><button className="btn-ghost" disabled={list.loading} onClick={() => setLimit(limit + 9)}>{list.loading ? 'Loading…' : 'Load more'}</button></div>}
        </State>
      </section>
    </>
  );
}
