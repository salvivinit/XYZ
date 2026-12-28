import sanitizeHtml from 'sanitize-html';
import { crud } from './crud.js';
import { Blog, Category, FAQ, Portfolio, Service, Testimonial, Video } from '../models/index.js';
import { ApiError, escapeRegex } from '../utils/http.js';

const byOrder = { order: 1, createdAt: -1 };
const liveBlog = () => ({ status: 'published', publishedAt: { $lte: new Date() } }); // future date = scheduled
const categoryFilter = async (slug, type) => {
  const c = await Category.findOne({ slug: String(slug), type }).lean();
  return c ? { category: c._id } : { _id: null }; // unknown slug matches nothing
};

export const portfolio = crud(Portfolio, {
  search: ['title', 'clientName', 'shortDescription', 'tags', 'industry'],
  sort: { featured: -1, completedAt: -1, createdAt: -1 },
  populate: [{ path: 'category', select: 'name slug' }, { path: 'videos', select: '-viewsByDay -publicId' }],
  publicSelect: '-description -creativeStrategy -productionDetails',
  async filters(q) {
    const f = {};
    if (q.category) Object.assign(f, await categoryFilter(q.category, 'portfolio'));
    if (q.industry) f.industry = new RegExp(`^${escapeRegex(q.industry)}$`, 'i');
    if (q.featured) f.featured = true;
    return f;
  },
  async afterSave(doc) {
    await Video.updateMany({ _id: { $in: doc.videos } }, { project: doc._id });
    await Video.updateMany({ _id: { $nin: doc.videos }, project: doc._id }, { $unset: { project: 1 } });
    await Portfolio.updateMany({ _id: { $ne: doc._id }, videos: { $in: doc.videos } }, { $pull: { videos: { $in: doc.videos } } });
  },
  async afterRemove(doc) { await Video.updateMany({ project: doc._id }, { $unset: { project: 1 } }); },
});

export async function portfolioBySlug(req, res) {
  const populate = [{ path: 'category', select: 'name slug' }, { path: 'videos', match: { uploadStatus: 'ready' }, select: '-viewsByDay -publicId' }];
  const item = await Portfolio.findOne({ slug: String(req.params.slug), status: 'published' }).populate(populate).lean();
  if (!item) throw new ApiError(404, 'Project not found');
  const related = await Portfolio.find({
    _id: { $ne: item._id }, status: 'published',
    $or: [{ category: item.category?._id ?? null }, { industry: item.industry || null }, { tags: { $in: item.tags } }],
  }).limit(3).select('title slug thumbnail shortDescription category').populate('category', 'name').lean();
  res.json({ ...item, related });
}

export async function industries(req, res) {
  res.json((await Portfolio.distinct('industry', { status: 'published' })).filter(Boolean).sort());
}

export const service = crud(Service, { search: ['title', 'summary'], sort: byOrder });

export async function serviceBySlug(req, res) {
  const item = await Service.findOne({ slug: String(req.params.slug), status: 'published' }).lean();
  if (!item) throw new ApiError(404, 'Service not found');
  const projects = await Portfolio.find({ service: item._id, status: 'published' }).limit(6)
    .select('title slug thumbnail shortDescription category').populate('category', 'name').lean();
  res.json({ ...item, projects });
}

const cleanHtml = (html) => sanitizeHtml(html, {
  allowedTags: ['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'strong', 'em', 's', 'u', 'a', 'img', 'code', 'pre', 'br', 'hr'],
  allowedAttributes: { a: ['href', 'rel', 'target'], img: ['src', 'alt'] },
  allowedSchemes: ['https', 'http', 'mailto'],
  transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) },
});

export const blog = crud(Blog, {
  search: ['title', 'excerpt', 'tags'],
  sort: { publishedAt: -1, createdAt: -1 },
  populate: [{ path: 'category', select: 'name slug' }],
  publicFilter: liveBlog,
  publicSelect: '-content',
  async filters(q) {
    const f = {};
    if (q.category) Object.assign(f, await categoryFilter(q.category, 'blog'));
    if (q.featured) f.featured = true;
    return f;
  },
  beforeSave: (d) => (typeof d.content === 'string' ? { ...d, content: cleanHtml(d.content) } : d),
});

export async function blogBySlug(req, res) {
  const item = await Blog.findOne({ slug: String(req.params.slug), ...liveBlog() }).populate('category', 'name slug').lean();
  if (!item) throw new ApiError(404, 'Article not found');
  const related = await Blog.find({ _id: { $ne: item._id }, ...liveBlog(), $or: [{ category: item.category?._id ?? null }, { tags: { $in: item.tags } }] })
    .limit(3).select('title slug cover excerpt readingMinutes').lean();
  res.json({ ...item, related });
}

export const testimonial = crud(Testimonial, { search: ['clientName', 'company', 'content'], sort: byOrder });
export const faq = crud(FAQ, { search: ['question', 'answer', 'category'], sort: { category: 1, order: 1 } });
export const category = crud(Category, {
  search: ['name'], sort: { type: 1, name: 1 }, publicFilter: () => ({}),
  filters: async (q) => (q.type ? { type: String(q.type) } : {}),
  async afterRemove(doc) {
    await Promise.all([Portfolio, Blog, Video].map((M) => M.updateMany({ category: doc._id }, { $unset: { category: 1 } })));
  },
});
