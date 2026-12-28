import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Cta, Picture, Seo, State } from '../../components/common';
import { VideoPlayer } from '../../components/video';
import { ProjectGrid } from '../../components/portfolio';
import { useFetch } from '../../hooks/useFetch';
import { date } from '../../utils/format';
import NotFound from '../NotFound';

// Also used by the admin preview, which passes a draft fetched from a protected endpoint.
export function CaseStudy({ p }) {
  const videos = (p.videos || []).filter((v) => v.uploadStatus === 'ready');
  const [current, setCurrent] = useState(0);
  useEffect(() => setCurrent(0), [p._id]);
  const video = videos[current];
  const facts = [['Client', p.clientName], ['Industry', p.industry], ['Category', p.category?.name], ['Completed', date(p.completedAt)]].filter(([, v]) => v);
  const block = (title, body) => body && <section><h2 className="mb-4 text-3xl">{title}</h2><div className="whitespace-pre-line leading-8 text-muted">{body}</div></section>;
  return (
    <article className="wrap pb-10 pt-32">
      <p className="eyebrow">{p.category?.name || 'Case study'}</p>
      <h1 className="h-xl max-w-5xl">{p.title}</h1>
      <p className="mt-5 max-w-2xl text-lg text-muted">{p.shortDescription}</p>
      <div className="mt-10">
        {video ? <VideoPlayer video={video} className="max-h-[80vh]" /> : <Picture eager src={p.thumbnail} alt={p.title} sizes="100vw" className="aspect-video w-full rounded-2xl" />}
        {video && <div className="mt-3"><h2 className="text-xl">{video.title}</h2><p className="text-sm text-muted">{video.description}</p></div>}
        {videos.length > 1 && (
          <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
            {videos.map((v, i) => (
              <button key={v._id} onClick={() => setCurrent(i)} aria-pressed={i === current} className={`w-40 shrink-0 rounded-xl border-2 p-1 text-left text-xs ${i === current ? 'border-accent' : 'border-transparent'}`}>
                <Picture src={v.thumbnail || p.thumbnail} className="mb-1 aspect-video w-full rounded-lg" />{v.title}
              </button>
            ))}
          </div>
        )}
      </div>
      <dl className="my-14 grid grid-cols-2 gap-6 border-y border-line py-8 md:grid-cols-4">{facts.map(([k, v]) => <div key={k}><dt className="text-xs uppercase tracking-widest text-muted">{k}</dt><dd className="mt-1">{v}</dd></div>)}</dl>
      <div className="mx-auto max-w-3xl space-y-14">
        {block('Project overview', p.description)}
        {p.objectives?.length > 0 && <section><h2 className="mb-4 text-3xl">Campaign objectives</h2><ul className="list-disc space-y-2 pl-5 text-muted">{p.objectives.map((o) => <li key={o}>{o}</li>)}</ul></section>}
        {block('Creative concept and strategy', p.creativeStrategy)}
        {block('Production', p.productionDetails)}
        {p.results?.length > 0 && <section><h2 className="mb-4 text-3xl">Results</h2><dl className="grid grid-cols-2 gap-6 sm:grid-cols-3">{p.results.map((r) => <div key={r.label} className="flex flex-col-reverse border-t border-ink pt-3"><dt className="text-sm text-muted">{r.label}</dt><dd className="font-display text-3xl">{r.value}</dd></div>)}</dl></section>}
        {p.tags?.length > 0 && <ul className="flex flex-wrap gap-2">{p.tags.map((t) => <li key={t} className="rounded-full border border-line px-3 py-1 text-xs">{t}</li>)}</ul>}
      </div>
      {p.related?.length > 0 && <section className="section"><h2 className="h-lg mb-8">Related work</h2><ProjectGrid projects={p.related} /></section>}
    </article>
  );
}

export default function ProjectDetail() {
  const { slug } = useParams();
  const { data: p, loading, error } = useFetch(`/portfolio/${slug}`);
  if (loading) return <div className="wrap pt-32"><State loading /></div>;
  if (error) return <NotFound />;
  return (
    <>
      <Seo title={p.seo?.title || p.title} description={p.seo?.description || p.shortDescription} image={p.seo?.image || p.thumbnail} type="article"
        jsonLd={p.videos?.[0]?.url ? { '@context': 'https://schema.org', '@type': 'VideoObject', name: p.title, description: p.shortDescription,
          thumbnailUrl: p.thumbnail || p.videos[0].thumbnail, contentUrl: new URL(p.videos[0].url, window.location.origin).href, uploadDate: p.videos[0].createdAt } : undefined} />
      <CaseStudy p={p} />
      <Cta />
    </>
  );
}
