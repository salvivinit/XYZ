import { ApiError, escapeRegex, paging } from '../utils/http.js';
import { log } from '../services/activity.js';

// Shared list/read/create/update/delete logic. Each resource only declares what differs.
export function crud(Model, {
  search = ['title'], sort = { createdAt: -1 }, populate = [], publicFilter = () => ({ status: 'published' }),
  filters = async () => ({}), publicSelect = '', beforeSave = (d) => d, afterSave = async () => {}, afterRemove = async () => {},
} = {}) {
  const fields = Object.keys(Model.schema.paths).filter((p) => !['_id', '__v', 'createdAt', 'updatedAt'].includes(p.split('.')[0]));
  const allowed = [...new Set(fields.map((p) => p.split('.')[0]))];
  const pick = (body = {}) => Object.fromEntries(allowed.filter((k) => k in body).map((k) => [k, body[k] === '' ? undefined : body[k]]));
  const label = (d) => d.title || d.name || d.clientName || d.question || d.id;

  const list = (isAdmin) => async (req, res) => {
    const { page, limit, skip } = paging(req.query, isAdmin ? 20 : 12);
    const and = [isAdmin ? {} : publicFilter(), await filters(req.query)];
    if (isAdmin && req.query.status) and.push({ status: String(req.query.status) });
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(String(req.query.q).slice(0, 80)), 'i');
      and.push({ $or: search.map((f) => ({ [f]: rx })) });
    }
    const where = { $and: and };
    const [items, total] = await Promise.all([
      Model.find(where).select(isAdmin ? '' : publicSelect).sort(sort).skip(skip).limit(limit).populate(populate).lean(),
      Model.countDocuments(where),
    ]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  };

  return {
    listPublic: list(false),
    listAdmin: list(true),
    async getById(req, res) {
      const doc = await Model.findById(req.params.id).populate(populate);
      if (!doc) throw new ApiError(404, 'Not found');
      res.json(doc);
    },
    async create(req, res) {
      const doc = await Model.create(beforeSave(pick(req.body)));
      await afterSave(doc);
      await log(req, 'created', Model.modelName, label(doc));
      res.status(201).json(doc);
    },
    async update(req, res) {
      const doc = await Model.findById(req.params.id);
      if (!doc) throw new ApiError(404, 'Not found');
      const before = doc.toObject();
      doc.set(beforeSave(pick(req.body)));
      await doc.save();
      await afterSave(doc, before);
      await log(req, 'updated', Model.modelName, label(doc));
      res.json(doc);
    },
    async remove(req, res) {
      const doc = await Model.findByIdAndDelete(req.params.id);
      if (!doc) throw new ApiError(404, 'Not found');
      await afterRemove(doc);
      await log(req, 'deleted', Model.modelName, label(doc));
      res.json({ message: 'Deleted' });
    },
  };
}
