import { Link, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { Accordion, Cta, PageHead, Picture, Reveal, Seo, State } from '../../components/common';
import { ProjectGrid } from '../../components/portfolio';
import { useFetch } from '../../hooks/useFetch';
import NotFound from '../NotFound';

export default function Services() {
  const list = useFetch('/services', { limit: 50 });
  return (
    <>
      <Seo title="Services" description="UGC video ads, product demos, testimonials, unboxing, lifestyle content, photography and strategy." />
      <PageHead eyebrow="Services" title="Everything from script to final cut" />
      <section className="wrap">
        <State {...list} onRetry={list.reload} empty={list.data?.items.length === 0 && 'No services published yet.'}>
          <div className="grid gap-10 md:grid-cols-2">
            {list.data?.items?.map((s) => (
              <Reveal key={s._id}>
                <Link to={`/services/${s.slug}`} className="group block">
                  {s.banner && <Picture src={s.banner} alt="" className="mb-4 aspect-video w-full rounded-2xl" />}
                  <div className="border-t border-ink pt-4"><h2 className="text-3xl group-hover:text-accent">{s.title}</h2><p className="mt-2 text-muted">{s.summary}</p><span className="mt-3 inline-block text-sm underline">Explore service</span></div>
                </Link>
              </Reveal>
            ))}
          </div>
        </State>
      </section>
      <Cta />
    </>
  );
}

export function ServiceDetail() {
  const { slug } = useParams();
  const { data: s, loading, error } = useFetch(`/services/${slug}`);
  if (loading) return <div className="wrap pt-32"><State loading /></div>;
  if (error) return <NotFound />;
  const bullets = (title, items) => items?.length > 0 && (
    <div><h2 className="mb-5 text-3xl">{title}</h2><ul className="space-y-3">{items.map((b) => <li key={b} className="flex gap-3"><Check size={18} className="mt-1 shrink-0 text-accent" />{b}</li>)}</ul></div>
  );
  return (
    <article>
      <Seo title={s.seo?.title || s.title} description={s.seo?.description || s.summary} image={s.seo?.image || s.banner}
        jsonLd={{ '@context': 'https://schema.org', '@type': 'Service', name: s.title, description: s.summary }} />
      <PageHead eyebrow="Service" title={s.title} text={s.summary}><Link to={`/contact?service=${encodeURIComponent(s.title)}`} className="btn mt-8">Ask about this service</Link></PageHead>
      {s.banner && <div className="wrap"><Picture eager src={s.banner} alt={s.title} sizes="100vw" className="aspect-[21/9] w-full rounded-3xl" /></div>}
      <div className="wrap section grid gap-14 md:grid-cols-2">
        <p className="whitespace-pre-line text-lg leading-8 md:col-span-2 md:max-w-3xl">{s.description}</p>
        {bullets('Benefits', s.benefits)}{bullets('Features', s.features)}
      </div>
      {s.process?.length > 0 && <section className="wrap"><h2 className="h-lg mb-8">Our process</h2><ol className="grid gap-6 md:grid-cols-5">{s.process.map((p, i) => <li key={p.title} className="border-t border-ink pt-4"><span className="text-sm text-accent">Step {i + 1}</span><h3 className="text-xl">{p.title}</h3><p className="text-sm text-muted">{p.text}</p></li>)}</ol></section>}
      {s.projects?.length > 0 && <section className="wrap section"><h2 className="h-lg mb-8">Related work</h2><ProjectGrid projects={s.projects} /></section>}
      {s.faqs?.length > 0 && <section className="wrap section"><h2 className="h-lg mb-8">Questions</h2><Accordion items={s.faqs} /></section>}
      <Cta />
    </article>
  );
}
