import fs from 'node:fs/promises';
import { isValidObjectId } from 'mongoose';
import { Portfolio, Video } from '../models/index.js';
import { removeMedia, storeMedia } from '../services/media.js';
import { log } from '../services/activity.js';
import { ApiError, escapeRegex, paging } from '../utils/http.js';

const META = ['title', 'description', 'category', 'tags', 'project', 'thumbnail', 'duration', 'format', 'width', 'height'];
const pickMeta = (body = {}) => {
  const out = {};
  for (const k of META) if (k in body) out[k] = body[k] === '' ? undefined : body[k];
  if (typeof out.tags === 'string') out.tags = out.tags.split(',').map((t) => t.trim()).filter(Boolean);
  return out;
};
const link = async (video) => {
  await Portfolio.updateMany({ _id: { $ne: video.project }, videos: video._id }, { $pull: { videos: video._id } });
  if (video.project) await Portfolio.updateOne({ _id: video.project }, { $addToSet: { videos: video._id } });
};

// Public: only videos that belong to a published project. Admin: everything.
export const list = (isAdmin) => async (req, res) => {
  const { page, limit, skip } = paging(req.query);
  const where = {};
  if (req.query.q) where.title = new RegExp(escapeRegex(req.query.q), 'i');
  if (!isAdmin) {
    where.uploadStatus = 'ready';
    where.project = { $in: await Portfolio.distinct('_id', { status: 'published' }) };
  }
  const [items, total] = await Promise.all([
    Video.find(where).select(isAdmin ? '-viewsByDay' : '-viewsByDay -publicId -uploadError').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Video.countDocuments(where),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
};

export async function upload(req, res) {
  if (!req.file) throw new ApiError(422, 'Choose a video file');
  let video;
  try {
    video = await Video.create(pickMeta(req.body));
    const stored = await storeMedia(req.file, 'video');
    const meta = Object.fromEntries(Object.entries(stored).filter(([, v]) => v !== undefined));
    if (video.thumbnail) delete meta.thumbnail; // keep a custom thumbnail
    video.set({ ...meta, uploadStatus: 'ready' });
    await video.save();
  } catch (err) {
    await fs.unlink(req.file.path).catch(() => {});
    if (video) await Video.updateOne({ _id: video._id }, { uploadStatus: 'failed', uploadError: err.message });
    throw err;
  }
  await link(video);
  await log(req, 'uploaded', 'Video', video.title);
  res.status(201).json(video);
}

export async function replaceFile(req, res) {
  if (!req.file) throw new ApiError(422, 'Choose a video file');
  const video = isValidObjectId(req.params.id) && await Video.findById(req.params.id);
  if (!video) { await fs.unlink(req.file.path).catch(() => {}); throw new ApiError(404, 'Video not found'); }
  const old = { id: video.publicId, type: video.resourceType };
  const stored = await storeMedia(req.file, 'video'); // old file is kept if this throws
  video.set({ duration: undefined, width: undefined, height: undefined, ...stored, uploadStatus: 'ready', uploadError: undefined });
  await video.save();
  await removeMedia(old.id, old.type);
  await log(req, 'replaced file for', 'Video', video.title);
  res.json(video);
}

export async function update(req, res) {
  const video = await Video.findById(req.params.id);
  if (!video) throw new ApiError(404, 'Video not found');
  video.set(pickMeta(req.body));
  await video.save();
  await link(video);
  await log(req, 'updated', 'Video', video.title);
  res.json(video);
}

export async function remove(req, res) {
  const video = await Video.findByIdAndDelete(req.params.id);
  if (!video) throw new ApiError(404, 'Video not found');
  await Portfolio.updateMany({ videos: video._id }, { $pull: { videos: video._id } });
  await removeMedia(video.publicId, video.resourceType);
  await log(req, 'deleted', 'Video', video.title);
  res.json({ message: 'Deleted' });
}

export async function view(req, res) {
  const day = new Date().toISOString().slice(0, 10);
  await Video.updateOne({ _id: req.params.id }, { $inc: { views: 1, [`viewsByDay.${day}`]: 1 } }, { timestamps: false });
  res.status(204).end();
}
