import { ActivityLog, Blog, Inquiry, Portfolio, Service, SiteSettings, Subscriber, Video } from '../models/index.js';
import { log } from '../services/activity.js';
import { maxSizes, storeMedia } from '../services/media.js';
import { env } from '../config/env.js';
import { ApiError, escapeRegex } from '../utils/http.js';

const KEYS = ['brand', 'hero', 'intro', 'homeSections', 'why', 'stats', 'process', 'cta', 'about', 'contact', 'socials', 'nav', 'footer', 'seo'];

export const getSettings = async (req, res) => res.json((await SiteSettings.findOne({ key: 'main' }).lean())?.data || {});

// Reject javascript:/data: links anywhere inside the settings tree.
const assertSafe = (value, depth = 0) => {
  if (depth > 6) throw new ApiError(422, 'Settings are nested too deeply');
  if (typeof value === 'string' && /^\s*(javascript|data|vbscript):/i.test(value)) throw new ApiError(422, 'Unsafe link');
  if (value && typeof value === 'object') Object.values(value).forEach((v) => assertSafe(v, depth + 1));
};
export async function updateSettings(req, res) {
  const changes = KEYS.filter((k) => k in (req.body || {}));
  if (!changes.length) throw new ApiError(422, 'Nothing to update');
  assertSafe(req.body);
  const doc = await SiteSettings.findOneAndUpdate({ key: 'main' },
    { $set: Object.fromEntries(changes.map((k) => [`data.${k}`, req.body[k]])) }, { returnDocument: 'after', upsert: true });
  await log(req, 'updated', 'SiteSettings', changes.join(', '));
  res.json(doc.data);
}

export async function search(req, res) {
  const q = String(req.query.q || '').trim().slice(0, 80);
  if (q.length < 2) return res.json({ projects: [], posts: [] });
  const rx = new RegExp(escapeRegex(q), 'i');
  const [projects, posts] = await Promise.all([
    Portfolio.find({ status: 'published', $or: [{ title: rx }, { clientName: rx }, { tags: rx }, { shortDescription: rx }] }).limit(6).select('title slug').lean(),
    Blog.find({ status: 'published', publishedAt: { $lte: new Date() }, $or: [{ title: rx }, { excerpt: rx }, { tags: rx }] }).limit(6).select('title slug').lean(),
  ]);
  res.json({ projects, posts });
}

export async function dashboard(req, res) {
  const [projects, videos, inquiries, blogs, services, subscribers, drafts, recentInquiries, recentProjects, activity, views, topVideos] = await Promise.all([
    Portfolio.countDocuments(), Video.countDocuments(), Inquiry.countDocuments(),
    Blog.countDocuments({ status: 'published', publishedAt: { $lte: new Date() } }),
    Service.countDocuments(), Subscriber.countDocuments(), Portfolio.countDocuments({ status: 'draft' }),
    Inquiry.find().sort({ createdAt: -1 }).limit(5).select('fullName email status createdAt').lean(),
    Portfolio.find().sort({ createdAt: -1 }).limit(5).select('title status createdAt').lean(),
    ActivityLog.find().sort({ createdAt: -1 }).limit(15).lean(),
    Video.aggregate([{ $group: { _id: null, total: { $sum: '$views' } } }]),
    Video.find({ views: { $gt: 0 } }).sort({ views: -1 }).limit(5).select('title views').lean(),
  ]);
  res.json({ counts: { projects, videos, inquiries, blogs, services, subscribers, drafts, views: views[0]?.total || 0 },
    recentInquiries, recentProjects, activity, topVideos, limits: maxSizes() });
}

export async function uploadImage(req, res) {
  if (!req.file) throw new ApiError(422, 'Choose an image');
  const { url } = await storeMedia(req.file, 'image');
  res.status(201).json({ url });
}

export async function sitemap(req, res) {
  const [projects, services, posts] = await Promise.all([
    Portfolio.find({ status: 'published' }).select('slug updatedAt').lean(),
    Service.find({ status: 'published' }).select('slug updatedAt').lean(),
    Blog.find({ status: 'published', publishedAt: { $lte: new Date() } }).select('slug updatedAt').lean(),
  ]);
  const urls = [
    ...['', '/about', '/services', '/portfolio', '/blog', '/faq', '/contact'].map((p) => ({ p })),
    ...projects.map((d) => ({ p: `/portfolio/${d.slug}`, d: d.updatedAt })),
    ...services.map((d) => ({ p: `/services/${d.slug}`, d: d.updatedAt })),
    ...posts.map((d) => ({ p: `/blog/${d.slug}`, d: d.updatedAt })),
  ];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls
    .map((u) => `<url><loc>${env.siteUrl}${u.p}</loc>${u.d ? `<lastmod>${u.d.toISOString()}</lastmod>` : ''}</url>`).join('')}</urlset>`);
}
export const robots = (req, res) =>
  res.type('text/plain').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${env.siteUrl}/sitemap.xml\n`);
