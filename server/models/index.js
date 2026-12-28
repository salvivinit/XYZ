import { Schema, model, ref, seo, status, slugPlugin } from './plugins.js';

const opts = { timestamps: true };
const str = (max = 300, extra = {}) => ({ type: String, trim: true, maxlength: max, ...extra });
const req = (max = 200) => str(max, { required: true });
const media = { url: String, publicId: String };
const faqItem = new Schema({ question: req(), answer: req(3000) }, { _id: false });
const step = new Schema({ title: req(), text: str(1000) }, { _id: false });

const admin = new Schema({
  name: req(), email: { ...req(), unique: true, lowercase: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'editor'], default: 'admin' },
  tokenVersion: { type: Number, default: 0 },
}, opts);

const category = new Schema({ name: req(80), type: { type: String, enum: ['portfolio', 'blog', 'video'], default: 'portfolio' } }, opts);
category.plugin(slugPlugin, { from: 'name' });
category.index({ type: 1, name: 1 });

const portfolio = new Schema({
  title: req(), shortDescription: req(400), description: str(20000),
  clientName: str(), industry: str(80), category: ref('Category'), service: ref('Service'),
  thumbnail: String, videos: [ref('Video')],
  objectives: [str()], creativeStrategy: str(10000), productionDetails: str(10000),
  results: [new Schema({ label: req(80), value: req(80) }, { _id: false })],
  tags: [str(40)], completedAt: Date,
  featured: { type: Boolean, default: false }, status, seo,
}, opts);
portfolio.plugin(slugPlugin);
portfolio.index({ status: 1, featured: 1, completedAt: -1 });
portfolio.index({ category: 1, industry: 1 });

const video = new Schema({
  title: req(), description: str(3000), category: ref('Category'), tags: [str(40)], project: ref('Portfolio'),
  url: String, publicId: String, resourceType: String, thumbnail: String,
  duration: Number, format: String, width: Number, height: Number, bytes: Number,
  uploadStatus: { type: String, enum: ['processing', 'ready', 'failed'], default: 'processing' },
  uploadError: String,
  views: { type: Number, default: 0 }, viewsByDay: { type: Map, of: Number, default: {} },
}, opts);
video.index({ createdAt: -1 });

const service = new Schema({
  title: req(), summary: req(400), description: str(20000), banner: String,
  benefits: [str()], features: [str()], process: [step], faqs: [faqItem],
  order: { type: Number, default: 0 }, status, seo,
}, opts);
service.plugin(slugPlugin);
service.index({ status: 1, order: 1 });

const blog = new Schema({
  title: req(), excerpt: req(500), content: { type: String, maxlength: 200000, default: '' },
  cover: String, author: str(80), authorBio: str(500), category: ref('Category'), tags: [str(40)],
  featured: { type: Boolean, default: false }, status, publishedAt: Date, readingMinutes: Number, seo,
}, opts);
blog.plugin(slugPlugin);
blog.index({ status: 1, publishedAt: -1 });
blog.pre('save', function () {
  const words = this.content.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  this.readingMinutes = Math.max(1, Math.ceil(words / 220));
  if (this.status === 'published' && !this.publishedAt) this.publishedAt = new Date();
});

const testimonial = new Schema({
  clientName: req(), company: str(), image: String, content: req(2000),
  order: { type: Number, default: 0 }, status,
}, opts);
const faq = new Schema({
  question: req(), answer: req(3000), category: str(80, { default: 'General' }),
  order: { type: Number, default: 0 }, status,
}, opts);
faq.index({ category: 1, order: 1 });

const inquiry = new Schema({
  fullName: req(), company: str(), email: req(), phone: str(30), website: str(500),
  services: [str(100)], budget: str(60), details: req(5000),
  contactMethod: { type: String, enum: ['email', 'phone', 'whatsapp'], default: 'email' },
  status: { type: String, enum: ['pending', 'contacted', 'converted', 'rejected'], default: 'pending', index: true },
  notes: str(5000),
}, opts);
inquiry.index({ createdAt: -1 });

const siteSettings = new Schema({
  key: { type: String, default: 'main', unique: true },
  data: { type: Schema.Types.Mixed, default: {} },
}, { ...opts, minimize: false });

const subscriber = new Schema({ email: { ...req(), unique: true, lowercase: true } }, opts);
const activity = new Schema({ admin: ref('Admin'), adminName: String, action: String, entity: String, label: String }, opts);
activity.index({ createdAt: -1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 });

const consumedUploadTicket = new Schema({
  jti: { type: String, required: true, unique: true },
  admin: { ...ref('Admin'), required: true },
  publicId: { type: String, required: true },
  expiresAt: { type: Date, required: true },
});
consumedUploadTicket.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Admin = model('Admin', admin);
export const Category = model('Category', category);
export const Portfolio = model('Portfolio', portfolio);
export const Video = model('Video', video);
export const Service = model('Service', service);
export const Blog = model('Blog', blog);
export const Testimonial = model('Testimonial', testimonial);
export const FAQ = model('FAQ', faq);
export const Inquiry = model('Inquiry', inquiry);
export const SiteSettings = model('SiteSettings', siteSettings);
export const Subscriber = model('Subscriber', subscriber);
export const ActivityLog = model('ActivityLog', activity);
export const ConsumedUploadTicket = model('ConsumedUploadTicket', consumedUploadTicket, 'consumed_upload_tickets');
