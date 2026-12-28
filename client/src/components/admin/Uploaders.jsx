import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { api, errorText } from '../../services/api';
import { useUI } from '../../context/UIContext';

let limits;
const getLimits = () => (limits ||= api.get('/admin/dashboard').then((r) => r.data.limits).catch(() => ({ videoMb: 100, imageMb: 10 })));

async function uploadDirect(file, resourceType, onProgress) {
  const { data: ticket } = await api.post('/uploads/signature', { resourceType });
  if (file.size > ticket.maxBytes) throw new Error(`File exceeds the ${Math.round(ticket.maxBytes / 1048576)} MB limit`);
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', ticket.apiKey);
  form.append('timestamp', String(ticket.timestamp));
  form.append('public_id', ticket.publicId);
  form.append('overwrite', 'false');
  form.append('allowed_formats', ticket.allowedFormats.join(','));
  form.append('signature', ticket.signature);

  await axios.post(
    `https://api.cloudinary.com/v1_1/${ticket.cloudName}/${resourceType}/upload`,
    form,
    { onUploadProgress: (event) => onProgress?.(event.total ? Math.round(event.loaded / event.total * 100) : 0) }
  );
  return ticket.uploadToken;
}

export async function uploadImage(file) {
  const { imageMb } = await getLimits();
  if (file.size > imageMb * 1048576) throw new Error(`Image must be under ${imageMb} MB`);
  const uploadToken = await uploadDirect(file, 'image');
  const { data } = await api.post('/uploads/finalize/image', { uploadToken });
  return data.asset.url;
}

export function ImageField({ value, onChange }) {
  const { toast } = useUI();
  const [busy, setBusy] = useState(false);
  const latest = useRef(onChange);
  latest.current = onChange;
  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try { const url = await uploadImage(file); latest.current(url); }
    catch (err) { toast(err.response ? errorText(err) : err.message, 'error'); }
    finally { setBusy(false); }
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      {value && <img src={value} alt="Current upload" className="h-20 w-28 rounded-lg object-cover" />}
      <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={pick} disabled={busy} className="text-sm" />
      {busy && <span className="text-sm" role="status">Uploading…</span>}
      {value && <button type="button" className="text-sm underline" onClick={() => onChange('')}>Remove</button>}
    </div>
  );
}

const readMeta = (file) => new Promise((resolve) => {
  const v = document.createElement('video');
  const url = URL.createObjectURL(file);
  const done = (meta) => { URL.revokeObjectURL(url); resolve(meta); };
  v.preload = 'metadata';
  v.onloadedmetadata = () => done({ duration: v.duration, width: v.videoWidth, height: v.videoHeight });
  v.onerror = () => done({});
  v.src = url;
});

export function VideoUploader({ onUploaded, replaceId, multiple = !replaceId, extra = {} }) {
  const [jobs, setJobs] = useState([]);
  const [max, setMax] = useState(100);
  useEffect(() => { getLimits().then((l) => setMax(l.videoMb)); }, []);
  const patch = (key, data) => setJobs((all) => all.map((j) => (j.key === key ? { ...j, ...data } : j)));

  const run = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    const queued = files.map((file, i) => ({ key: `${file.name}-${i}-${Date.now()}`, name: file.name, file, progress: 0, status: 'Waiting' }));
    setJobs(queued);
    for (const job of queued) {
      if (!['video/mp4', 'video/quicktime', 'video/webm'].includes(job.file.type)) {
        patch(job.key, { status: 'Only MP4, MOV or WebM', failed: true }); continue;
      }
      if (job.file.size > max * 1048576) {
        patch(job.key, { status: `Over the ${max} MB limit`, failed: true }); continue;
      }
      try {
        const uploadToken = await uploadDirect(job.file, 'video', (progress) =>
          patch(job.key, { progress, status: progress < 100 ? 'Uploading' : 'Verifying…' })
        );
        const meta = replaceId ? {} : { ...(await readMeta(job.file)), ...extra, title: job.name.replace(/\.[^.]+$/, '') };
        const endpoint = replaceId ? `/videos/${replaceId}/file/finalize` : '/videos/finalize';
        const { data } = await api.post(endpoint, { uploadToken, ...meta });
        patch(job.key, { status: 'Done', progress: 100 });
        onUploaded?.(data);
      } catch (err) {
        patch(job.key, { status: errorText(err) || err.message, failed: true });
      }
    }
  };
  const busy = jobs.some((j) => !j.failed && j.status !== 'Done');
  return (
    <div>
      <label className="block text-sm"><span className="mb-1 block">{replaceId ? 'Replace the video file' : 'Upload videos'} (MP4, MOV, WebM, up to {max} MB)</span>
        <input type="file" multiple={multiple} accept="video/mp4,video/quicktime,video/webm" onChange={run} disabled={busy} /></label>
      <ul className="mt-2 space-y-2" aria-live="polite">
        {jobs.map((j) => (
          <li key={j.key} className="text-xs">
            <div className="flex justify-between gap-3"><span className="truncate">{j.name}</span><span className={j.failed ? 'text-red-600' : ''}>{j.status} {j.status === 'Uploading' && `${j.progress}%`}</span></div>
            <progress className="h-1 w-full" max="100" value={j.progress} />
          </li>
        ))}
      </ul>
    </div>
  );
}
