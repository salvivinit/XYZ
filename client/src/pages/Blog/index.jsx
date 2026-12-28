import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { Cta, PageHead, Picture, Seo, State } from '../../components/common';
import { useFetch } from '../../hooks/useFetch';
import { date } from '../../utils/format';
import NotFound from '../NotFound';

const Card = ({ post: b, large }) => (
  <Link to={`/blog/${b.slug}`} className={`group block ${large ? 'md:col-span-2' : ''}`}>
    <Picture src={b.cover} alt="" className="aspect-video w-full rounded-2xl" />
    <p className="mt-4 text-xs text-muted">{[b.category?.name, date(b.publishedAt), `${b.readingMinutes} min read`].filter(Boolean).join(' · ')}</p>
    <h2 className={`mt-1 group-hover:text-accent ${large ? 'text-4xl' : 'text-2xl'}`}>{b.title}</h2>
    <p className="mt-2 text-sm text-muted">{b.excerpt}</p>
  </Link>
);

export default function Blog() {
  const [q, setQ] = useState(''); const [category, setCategory] = useState(''); const [page, setPage] = useState(1);
  const list = useFetch('/blogs', { q, category, page, limit: 9 });
  const featured = useFetch('/blogs', { featured: 1, limit: 2 });
  const categories = useFetch('/categories', { type: 'blog' });
  const browsing = !q && !category && page === 1;
  return (
    <>
      <Seo title="Journal" description="Notes on UGC advertising, creative strategy and video production." />
      <PageHead eyebrow="Journal" title="Notes from the studio" />
      <section className="wrap pb-24">
        {browsing && featured.data?.items.length > 0 && <div className="mb-16 grid gap-8 md:grid-cols-4">{featured.data.items?.map((b) => <Card key={b._id} post={b} large />)}</div>}
        <div className="mb-10 grid gap-3 sm:grid-cols-[2fr_1fr]">
          <input type="search" className="input" aria-label="Search articles" placeholder="Search articles" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          <select className="input" aria-label="Category" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
            <option value="">All categories</option>{categories.data?.items?.map((c) => <option key={c._id} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
        <State {...list} loading={list.loading && !list.data} onRetry={list.reload} empty={list.data?.items.length === 0 && 'No articles found.'}>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">{list.data?.items?.map((b) => <Card key={b._id} post={b} />)}</div>
          {list.data?.pages > 1 && <div className="mt-12 flex items-center justify-center gap-4"><button className="btn-ghost" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span className="text-sm">{page} / {list.data.pages}</span><button className="btn-ghost" disabled={page >= list.data.pages} onClick={() => setPage(page + 1)}>Next</button></div>}
        </State>
      </section>
    </>
  );
}

export function BlogDetail() {
  const { slug } = useParams();
  const { data: b, loading, error } = useFetch(`/blogs/${slug}`);
  if (loading) return <div className="wrap pt-32"><State loading /></div>;
  if (error) return <NotFound />;
  return (
    <>
      <Seo title={b.seo?.title || b.title} description={b.seo?.description || b.excerpt} image={b.seo?.image || b.cover} type="article"
        jsonLd={{ '@context': 'https://schema.org', '@type': 'Article', headline: b.title, datePublished: b.publishedAt, dateModified: b.updatedAt, author: { '@type': b.author ? 'Person' : 'Organization', name: b.author || 'Editorial team' } }} />
      <article className="mx-auto max-w-3xl px-5 pt-36">
        <p className="eyebrow">{b.category?.name}</p>
        <h1 className="h-lg">{b.title}</h1>
        <p className="mt-4 text-sm text-muted">{[b.author, date(b.publishedAt), `${b.readingMinutes} min read`].filter(Boolean).join(' · ')}</p>
        {b.cover && <Picture eager src={b.cover} alt="" className="my-10 aspect-video w-full rounded-2xl" />}
        <div className="prose-body mt-10" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(b.content) }} />
        {b.authorBio && <aside className="card mt-12 p-6"><b>{b.author}</b><p className="text-sm text-muted">{b.authorBio}</p></aside>}
      </article>
      {b.related?.length > 0 && <section className="wrap section"><h2 className="h-lg mb-8">Related articles</h2><div className="grid gap-10 md:grid-cols-3">{b.related.map((r) => <Card key={r._id} post={r} />)}</div></section>}
      <Cta />
    </>
  );
}
