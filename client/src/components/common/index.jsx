import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { img, srcSet, safeHref } from '../../utils/format';

export function Seo({ title, description, image, type = 'website', jsonLd, noindex }) {
  const { site } = useSite();
  const name = site.brand?.name || 'UGC Studio';
  const full = title ? `${title} | ${name}` : site.seo?.title || name;
  const desc = description || site.seo?.description || '';
  const picture = image || site.seo?.image;
  const url = window.location.origin + window.location.pathname;
  return (
    <Helmet>
      <title>{full}</title>
      <meta name="description" content={desc} />
      <link rel="canonical" href={url} />
      <meta property="og:title" content={full} />
      <meta property="og:description" content={desc} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      {picture && <meta property="og:image" content={new URL(picture, window.location.origin).href} />}
      <meta name="twitter:card" content="summary_large_image" />
      {noindex && <meta name="robots" content="noindex" />}
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>}
    </Helmet>
  );
}

export const Reveal = ({ children, delay = 0, className }) => (
  <motion.div className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.6, delay }}>{children}</motion.div>
);

export const Picture = ({ src, alt = '', className = '', sizes = '(max-width:768px) 100vw, 50vw', eager }) =>
  src ? <img src={img(src)} srcSet={srcSet(src)} sizes={sizes} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" className={`object-cover ${className}`} />
    : <div aria-hidden="true" className={`bg-line ${className}`} />;

export const PageHead = ({ eyebrow, title, text, children }) => (
  <header className="wrap pb-12 pt-36 md:pt-44">
    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
    <motion.h1 className="h-xl max-w-5xl" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>{title}</motion.h1>
    {text && <p className="mt-6 max-w-2xl text-lg text-muted">{text}</p>}
    {children}
  </header>
);

export const Skeleton = ({ count = 6, className = 'aspect-[4/5]' }) => (
  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading">
    {Array.from({ length: count }, (_, i) => <div key={i} className={`animate-pulse rounded-2xl bg-line ${className}`} />)}
  </div>
);

export const State = ({ loading, error, empty, onRetry, children, skeleton }) => {
  if (loading) return skeleton || <Skeleton />;
  if (error) return <div className="card p-10 text-center"><p className="mb-4">{error}</p>{onRetry && <button className="btn" onClick={onRetry}>Try again</button>}</div>;
  if (empty) return <p className="card p-10 text-center text-muted">{empty}</p>;
  return children;
};

export function Accordion({ items }) {
  const [open, setOpen] = useState(null);
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((f, i) => (
        <div key={f._id || i}>
          <h3><button className="flex w-full items-center justify-between gap-6 py-5 text-left text-lg" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            {f.question}<Plus size={20} className={`shrink-0 transition ${open === i ? 'rotate-45' : ''}`} />
          </button></h3>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                <p className="max-w-3xl whitespace-pre-line pb-6 text-muted">{f.answer}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

export function Cta() {
  const { site } = useSite();
  return (
    <section className="wrap section">
      <Reveal className="rounded-3xl bg-ink px-6 py-16 text-center text-paper md:py-24">
        <h2 className="h-lg mx-auto max-w-3xl">{site.cta?.title || "Let's work together"}</h2>
        <p className="mx-auto mt-4 max-w-xl opacity-70">{site.cta?.text}</p>
        <Link to="/contact" className="btn mt-8 !bg-paper !text-ink">Let's Work Together</Link>
      </Reveal>
    </section>
  );
}

export const ExternalLink = ({ url, children, ...rest }) => <a href={safeHref(url)} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>;

export function ScrollTop({ path }) {
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [path]);
  return null;
}
