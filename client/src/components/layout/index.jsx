import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowRight, ArrowUp, ArrowUpRight, Menu, MessageCircle, Moon, Search, Sun, X } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { useUI } from '../../context/UIContext';
import { useFetch } from '../../hooks/useFetch';
import { api, errorText } from '../../services/api';
import { ExternalLink } from '../common';

function SearchOverlay({ onClose }) {
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 300); return () => clearTimeout(t); }, [q]);
  const { data } = useFetch(term.length > 1 ? '/search' : null, { q: term });
  const results = term.length > 1 && data ? [...(Array.isArray(data.projects) ? data.projects : []).map((p) => [p, '/portfolio/', 'Project']), ...(Array.isArray(data.posts) ? data.posts : []).map((p) => [p, '/blog/', 'Article'])] : null;
  return (
    <div className="fixed inset-0 z-50 bg-black/60 p-4 pt-24" onClick={onClose} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Search" className="card mx-auto max-w-xl p-4" onClick={(e) => e.stopPropagation()}>
        <input autoFocus className="input" type="search" placeholder="Search projects and articles" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        {results && (
          <ul className="mt-3">
            {results.length === 0 && <li className="p-3 text-muted">No matches</li>}
            {results.map(([item, base, kind]) => (
              <li key={item._id}><Link to={base + item.slug} onClick={onClose} className="flex justify-between rounded-lg p-3 hover:bg-line">{item.title}<span className="text-xs text-muted">{kind}</span></Link></li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function Header() {
  const { site } = useSite();
  const { theme, toggleTheme } = useUI();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); setSearch(false); }, [pathname]);
  const links = site.nav || [];
  const linkClass = ({ isActive }) => `transition hover:text-accent ${isActive ? 'text-accent' : ''}`;
  const item = (l) => (l.url?.startsWith('/')
    ? <NavLink key={l.url + l.label} to={l.url} className={linkClass}>{l.label}</NavLink>
    : <ExternalLink key={l.url + l.label} url={l.url}>{l.label}</ExternalLink>);
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
        <div className="wrap flex h-18 items-center justify-between py-4">
          <Link to="/" className="font-display text-xl font-semibold">{site.brand?.name || 'UGC Studio'}</Link>
          <nav aria-label="Main" className="hidden gap-7 text-sm lg:flex">{links.map(item)}</nav>
          <div className="flex items-center gap-1">
            <button className="p-2" aria-label="Search" onClick={() => setSearch(true)}><Search size={18} /></button>
            <button className="p-2" aria-label="Toggle theme" onClick={toggleTheme}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
            <Link to="/contact" className="btn ml-2 hidden !py-2 sm:inline-flex">Contact</Link>
            <button className="p-2 lg:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
          </div>
        </div>
        {open && <nav aria-label="Mobile" className="wrap flex flex-col gap-4 border-t border-line py-6 text-2xl font-display lg:hidden">{links.map(item)}<NavLink to="/contact" className={linkClass}>Contact</NavLink></nav>}
      </header>
      {search && <SearchOverlay onClose={() => setSearch(false)} />}
    </>
  );
}

function Newsletter() {
  const { toast } = useUI();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();
  const submit = async (values) => {
    try { toast((await api.post('/newsletter', values)).data.message); reset(); } catch (e) { toast(errorText(e), 'error'); }
  };
  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <div className="flex items-center gap-2 rounded-full border border-line bg-surface p-1.5 focus-within:border-accent">
        <input className="w-full min-w-0 flex-1 bg-transparent px-4 text-sm outline-none" type="email" placeholder="Your email address" aria-label="Email address" {...register('email', { required: 'Enter your email', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' } })} />
        <button className="btn shrink-0" disabled={isSubmitting}>Subscribe <ArrowRight size={16} /></button>
      </div>
      {errors.email && <p role="alert" className="mt-2 pl-4 text-sm text-red-400">{errors.email.message}</p>}
    </form>
  );
}

const Column = ({ title, children }) => (
  <div>
    <h2 className="mb-5 font-sans text-xs font-semibold uppercase tracking-[0.2em] text-muted">{title}</h2>
    <ul className="space-y-3 text-[15px]">{children}</ul>
  </div>
);
const footLink = 'inline-block transition hover:translate-x-1 hover:text-accent';

export function Footer() {
  const { site } = useSite();
  const services = useFetch('/services', { limit: 6 });
  const c = site.contact || {};
  const name = site.brand?.name || 'UGC Studio';
  return (
    // "dark" switches the colour variables, so the footer stays dark in both themes.
    <footer className="dark overflow-hidden border-t border-line bg-paper text-ink">
      <div className="wrap grid grid-cols-1 gap-8 border-b border-line py-14 md:py-20 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <h2 className="text-3xl leading-tight sm:text-5xl">Ideas for ads people <em className="text-accent">actually watch.</em></h2>
          <p className="mt-4 text-muted">Get our studio notes in your inbox.</p>
        </div>
        <Newsletter />
      </div>

      <div className="wrap grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr_1.2fr]">
        <div>
          <Link to="/" className="font-display text-2xl">{name}</Link>
          <p className="mt-4 max-w-xs text-sm leading-6 text-muted">{site.footer?.text}</p>
          <Link to="/contact" className="btn mt-6">Start a project <ArrowUpRight size={16} /></Link>
        </div>
        <nav aria-label="Footer">
          <Column title="Explore">
            {(site.nav || []).map((l) => <li key={l.url + l.label}>{l.url?.startsWith('/') ? <Link to={l.url} className={footLink}>{l.label}</Link> : <ExternalLink url={l.url} className={footLink}>{l.label}</ExternalLink>}</li>)}
          </Column>
        </nav>
        <Column title="Services">
          {services.data?.items?.map((s) => <li key={s._id}><Link to={`/services/${s.slug}`} className={footLink}>{s.title}</Link></li>)}
        </Column>
        <Column title="Get in touch">
          {c.email && <li><a href={`mailto:${c.email}`} className="break-all transition hover:text-accent">{c.email}</a></li>}
          {c.phone && <li><a href={`tel:${c.phone}`} className="transition hover:text-accent">{c.phone}</a></li>}
          {c.address && <li className="whitespace-pre-line text-muted">{c.address}</li>}
          {site.socials?.length > 0 && (
            <li className="flex flex-wrap gap-2 pt-3">
              {site.socials.map((s) => <ExternalLink key={s.url} url={s.url} className="rounded-full border border-line px-4 py-2 text-sm transition hover:border-accent hover:text-accent">{s.label}</ExternalLink>)}
            </li>
          )}
        </Column>
      </div>

      {/* Oversized wordmark, stretched to the container width whatever the agency name is. */}
      <div className="wrap" aria-hidden="true">
        <svg viewBox="0 0 1000 120" className="w-full fill-current opacity-10">
          <text x="0" y="95" textLength="1000" lengthAdjust="spacingAndGlyphs" className="font-display" fontSize="120">{name}</text>
        </svg>
      </div>

      <div className="wrap flex flex-wrap items-center justify-between gap-4 border-t border-line py-6 pr-24 text-xs text-muted">
        <p>© {new Date().getFullYear()} {name}. All rights reserved.</p>
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="inline-flex items-center gap-2 transition hover:text-accent">Back to top <ArrowUp size={14} /></button>
      </div>
    </footer>
  );
}

export function WhatsAppButton() {
  const { site } = useSite();
  const number = (site.contact?.whatsapp || '').replace(/\D/g, '');
  if (!number) return null;
  return <ExternalLink url={`https://wa.me/${number}`} aria-label="Chat on WhatsApp" className="fixed bottom-5 right-5 z-40 rounded-full bg-[#1fae53] p-4 text-white shadow-lg transition hover:scale-110"><MessageCircle size={22} /></ExternalLink>;
}
