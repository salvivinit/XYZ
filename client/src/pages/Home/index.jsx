import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Cta, Picture, Reveal, Seo, State } from '../../components/common';
import { Slider } from '../../components/portfolio';
import { useSite } from '../../context/SiteContext';
import { useFetch } from '../../hooks/useFetch';

const Title = ({ eyebrow, children }) => <Reveal className="mb-12">{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h2 className="h-lg max-w-3xl">{children}</h2></Reveal>;

function Hero({ hero = {} }) {
  const words = (hero.headline || '').split(' ');
  return (
    <section className="wrap grid gap-10 pb-16 pt-32 md:pt-40 lg:grid-cols-[1.4fr_1fr] lg:items-end">
      <div>
        <h1 className="h-xl" aria-label={hero.headline}>
          {words.map((w, i) => <motion.span aria-hidden="true" key={i} className="mr-[0.22em] inline-block" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>{w}</motion.span>)}
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted">{hero.subheading}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/contact" className="btn">Let's Work Together</Link>
          <Link to="/portfolio" className="btn-ghost">Explore Our Work</Link>
        </div>
      </div>
      <div className="aspect-[4/5] overflow-hidden rounded-3xl bg-ink">
        {hero.videoUrl ? <video src={hero.videoUrl} poster={hero.posterUrl || undefined} autoPlay muted loop playsInline className="h-full w-full object-cover" />
          : hero.posterUrl ? <Picture eager src={hero.posterUrl} className="h-full w-full" />
          : <div aria-hidden="true" className="flex h-full flex-col justify-between p-8 text-paper">
              {['Hook.', 'Show.', 'Tell.', 'Test.'].map((w, i) => <motion.span key={w} className="font-display text-5xl" animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 4, delay: i, repeat: Infinity }}>{w}</motion.span>)}
            </div>}
      </div>
    </section>
  );
}

export default function Home() {
  const { site, loading } = useSite();
  const featured = useFetch('/portfolio', { featured: 1, limit: 8 });
  const services = useFetch('/services', { limit: 20 });
  const testimonials = useFetch('/testimonials', { limit: 9 });

  const sections = {
    intro: () => site.intro && (
      <section className="wrap section border-t border-line">
        <Title eyebrow="Who we are">{site.intro.title}</Title>
        <p className="mb-12 max-w-2xl text-lg text-muted">{site.intro.text}</p>
        <div className="grid gap-8 md:grid-cols-3">{site.intro.points?.map((p) => <Reveal key={p.title} className="border-t border-ink pt-4"><h3 className="text-xl">{p.title}</h3><p className="mt-2 text-muted">{p.text}</p></Reveal>)}</div>
      </section>
    ),
    featured: () => (
      <section className="wrap section">
        <Title eyebrow="Selected work">Featured projects</Title>
        <State {...featured} onRetry={featured.reload} empty={Array.isArray(featured.data?.items) && featured.data.items.length === 0 && 'New work is on the way.'}>
          <Slider projects={featured.data?.items || []} />
        </State>
      </section>
    ),
    services: () => (
      <section className="wrap section">
        <Title eyebrow="Services">What we make</Title>
        <ul className="border-t border-line">
          {(Array.isArray(services.data?.items) ? services.data.items : []).map((s) => (
            <li key={s._id} className="border-b border-line">
              <Link to={`/services/${s.slug}`} className="group grid gap-2 py-6 transition hover:pl-3 md:grid-cols-2">
                <span className="font-display text-2xl group-hover:text-accent">{s.title}</span><span className="text-muted">{s.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ),
    why: () => (
      <section className="wrap section">
        <Title eyebrow="Why us">Why brands choose us</Title>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{(Array.isArray(site.why) ? site.why : []).map((w, i) => <Reveal key={w.title} delay={i * 0.08}><p className="font-display text-4xl text-accent">0{i + 1}</p><h3 className="mt-3 text-xl">{w.title}</h3><p className="mt-2 text-sm text-muted">{w.text}</p></Reveal>)}</div>
      </section>
    ),
    stats: () => Array.isArray(site.stats) && site.stats.length > 0 && (
      <section className="wrap"><dl className="grid grid-cols-2 gap-8 border-y border-line py-14 lg:grid-cols-4">
        {site.stats.map((s) => <div key={s.label} className="flex flex-col-reverse"><dt className="text-sm text-muted">{s.label}</dt><dd className="font-display text-5xl">{s.value}</dd></div>)}
      </dl></section>
    ),
    testimonials: () => Array.isArray(testimonials.data?.items) && testimonials.data.items.length > 0 && (
      <section className="wrap section">
        <Title eyebrow="Clients">What clients say</Title>
        <div className="grid gap-6 md:grid-cols-3">
          {testimonials.data.items.map((t) => (
            <figure key={t._id} className="card p-7">
              <blockquote className="font-display text-xl">“{t.content}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <Picture src={t.image} className="h-11 w-11 rounded-full" />
                <span className="text-sm"><b>{t.clientName}</b><br /><span className="text-muted">{t.company}</span></span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    ),
    process: () => (
      <section className="wrap section">
        <Title eyebrow="Process">How we work</Title>
        <ol className="grid gap-6 md:grid-cols-5">{(Array.isArray(site.process) ? site.process : []).map((p, i) => <li key={p.title} className="border-t border-ink pt-4"><span className="text-sm text-accent">Step {i + 1}</span><h3 className="mt-1 text-xl">{p.title}</h3><p className="mt-2 text-sm text-muted">{p.text}</p></li>)}</ol>
      </section>
    ),
    cta: () => <Cta />,
  };

  return (
    <>
      <Seo jsonLd={{ '@context': 'https://schema.org', '@type': 'Organization', name: site.brand?.name, url: window.location.origin, email: site.contact?.email }} />
      {loading ? <div className="wrap pt-32"><State loading /></div> : <Hero hero={site.hero} />}
      {(site.homeSections || []).filter((s) => s.enabled && sections[s.key]).map((s) => <div key={s.key}>{sections[s.key]()}</div>)}
    </>
  );
}
