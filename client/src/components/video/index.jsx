import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { api } from '../../services/api';
import { poster } from '../../utils/format';

export function VideoPlayer({ video, autoPlay, className = '' }) {
  const counted = useRef(null);
  const onPlay = () => {
    if (counted.current === video._id) return;
    counted.current = video._id;
    api.post(`/videos/${video._id}/view`).catch(() => {});
  };
  return (
    <video key={video.url} controls playsInline autoPlay={autoPlay} preload="metadata" poster={poster(video)} onPlay={onPlay}
      className={`w-full rounded-2xl bg-black ${className}`}>
      <source src={video.url} />
      Your browser cannot play this video.
    </video>
  );
}

export function VideoModal({ video, onClose }) {
  useEffect(() => {
    if (!video) return undefined;
    const previous = document.activeElement;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; previous?.focus?.(); };
  }, [video, onClose]);
  if (!video) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/90 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={video.title} className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
        <button autoFocus onClick={onClose} aria-label="Close video" className="mb-3 ml-auto block rounded-full bg-white p-2 text-black"><X size={18} /></button>
        <VideoPlayer video={video} autoPlay className="max-h-[80vh]" />
      </div>
    </div>, document.body,
  );
}
