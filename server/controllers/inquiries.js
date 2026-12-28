import { Inquiry, Subscriber } from '../models/index.js';
import { notifyInquiry } from '../services/notify.js';
import { log } from '../services/activity.js';
import { ApiError, escapeRegex, paging, toCsv } from '../utils/http.js';

const where = (q) => {
  const f = {};
  if (q.status) f.status = String(q.status);
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i');
    f.$or = ['fullName', 'company', 'email', 'details'].map((k) => ({ [k]: rx }));
  }
  return f;
};

export async function create(req, res) {
  if (req.body.fax) return res.status(201).json({ message: 'Thank you' }); // honeypot for bots
  const inquiry = await Inquiry.create(req.valid);
  notifyInquiry(inquiry).catch((e) => console.error('Inquiry email failed:', e.message));
  res.status(201).json({ message: 'Thank you. We will be in touch shortly.' });
}
export async function list(req, res) {
  const { page, limit, skip } = paging(req.query, 20);
  const f = where(req.query);
  const [items, total] = await Promise.all([Inquiry.find(f).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), Inquiry.countDocuments(f)]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}
export async function get(req, res) {
  const item = await Inquiry.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Inquiry not found');
  res.json(item);
}
export async function update(req, res) {
  const item = await Inquiry.findByIdAndUpdate(req.params.id, req.valid, { returnDocument: 'after', runValidators: true });
  if (!item) throw new ApiError(404, 'Inquiry not found');
  await log(req, 'updated', 'Inquiry', item.fullName);
  res.json(item);
}
export async function remove(req, res) {
  const item = await Inquiry.findByIdAndDelete(req.params.id);
  if (!item) throw new ApiError(404, 'Inquiry not found');
  await log(req, 'deleted', 'Inquiry', item.fullName);
  res.json({ message: 'Deleted' });
}
export async function exportCsv(req, res) {
  const rows = await Inquiry.find(where(req.query)).sort({ createdAt: -1 }).lean();
  res.attachment('inquiries.csv').type('text/csv').send(toCsv(rows,
    ['createdAt', 'fullName', 'company', 'email', 'phone', 'website', 'services', 'budget', 'contactMethod', 'status', 'details', 'notes']));
}
export async function subscribe(req, res) {
  await Subscriber.updateOne({ email: req.valid.email.toLowerCase() }, {}, { upsert: true });
  res.status(201).json({ message: 'You are subscribed' });
}
export async function subscribersCsv(req, res) {
  const rows = await Subscriber.find().sort({ createdAt: -1 }).lean();
  res.attachment('subscribers.csv').type('text/csv').send(toCsv(rows, ['email', 'createdAt']));
}
