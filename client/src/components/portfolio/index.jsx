import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Play } from 'lucide-react';
import { Picture, Reveal } from '../common';
import { VideoModal } from '../video';
import { img } from '../../utils/format';

export function ProjectCard({ project: p, onPlay }) {
  const [hover, setHover] = useState(false);
  const video = p.videos?.find((v) => v.uploadStatus === 'ready');
  const thumb = p.thumbnail || video?.thumbnail;
  const canHover = window.matchMedia('(hover: hover)').matches;
  return (
    <article className="group">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
        <Link to={`/portfolio/${p.slug}`} tabIndex={-1} aria-hidden="true">
          <Picture src={thumb} className="h-full w-full transition duration-700 group-hover:scale-105" />
          {hover && canHover && video && <video src={video.url} poster={img(thumb)} muted autoPlay loop playsInline className="absolute inset-0 h-full w-full object-cover" />}
        </Link>
        {video && onPlay && (
          <button onClick={() => onPlay(video)} aria-label={`Play ${p.title}`} className="absolute bottom-4 right-4 rounded-full bg-white p-4 text-black transition hover:scale-110">
            <Play size={18} fill="currentColor" />
          </button>
        )}
      </div>
      <p className="mt-4 text-xs uppercase tracking-widest text-muted">{[p.category?.name, p.industry].filter(Boolean).join(' · ')}</p>
      <h3 className="mt-1 text-2xl"><Link to={`/portfolio/${p.slug}`} className="hover:text-accent">{p.title}</Link></h3>
      <p className="mt-2 line-clamp-2 text-sm text-muted">{p.shortDescription}</p>
      <Link to={`/portfolio/${p.slug}`} className="mt-3 inline-flex items-center gap-1 text-sm font-medium underline underline-offset-4">View Project</Link>
    </article>
  );
}

export function ProjectGrid({ projects }) {
  const [active, setActive] = useState(null);
  return (
    <>
      <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p, i) => <Reveal key={p._id} delay={(i % 3) * 0.08}><ProjectCard project={p} onPlay={setActive} /></Reveal>)}
      </div>
      <VideoModal video={active} onClose={() => setActive(null)} />
    </>
  );
}

export function Slider({ projects }) {
  const track = useRef(null);
  const [active, setActive] = useState(null);
  const move = (dir) => track.current.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <>
      <div ref={track} className="flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4">
        {projects.map((p) => <div key={p._id} className="w-[82%] shrink-0 snap-start sm:w-[46%] lg:w-[32%]"><ProjectCard project={p} onPlay={setActive} /></div>)}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button className="btn-ghost !px-3" aria-label="Previous projects" onClick={() => move(-1)}><ArrowLeft size={18} /></button>
        <button className="btn-ghost !px-3" aria-label="Next projects" onClick={() => move(1)}><ArrowRight size={18} /></button>
      </div>
      <VideoModal video={active} onClose={() => setActive(null)} />
    </>
  );
}
