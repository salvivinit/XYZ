import mongoose from 'mongoose';
import { Category, ConsumedUploadTicket, Portfolio, Video } from '../models/index.js';
import { verifyUploadedAsset } from '../services/cloudinaryUpload.js';
import { removeMedia } from '../services/media.js';
import { log } from '../services/activity.js';
import { ApiError } from '../utils/http.js';

const expiry = (ticket) => new Date(ticket.exp * 1000);
const consume = async (session, ticket, adminId) => {
  await ConsumedUploadTicket.create([{
    jti: ticket.jti,
    admin: adminId,
    publicId: ticket.publicId,
    expiresAt: expiry(ticket),
  }], { session });
};

const videoMeta = (body = {}) => ({
  title: String(body.title || '').trim(),
  description: String(body.description || '').trim(),
  category: body.category || undefined,
  tags: Array.isArray(body.tags) ? body.tags : [],
  project: body.project || undefined,
  thumbnail: body.thumbnail || undefined,
});
const linkVideo = async (video, session) => {
  if (video.category) {
    const category = await Category.findOne({ _id: video.category, type: 'video' }).session(session);
    if (!category) throw new ApiError(422, 'Selected video category does not exist');
  }
  await Portfolio.updateMany(
    { _id: { $ne: video.project }, videos: video._id },
    { $pull: { videos: video._id } },
    { session }
  );
  if (video.project) {
    const project = await Portfolio.findById(video.project).session(session);
    if (!project) throw new ApiError(422, 'Selected portfolio project does not exist');
    await Portfolio.updateOne({ _id: video.project }, { $addToSet: { videos: video._id } }, { session });
  }
};

async function consumeAndCreate(ticket, adminId, create) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      await consume(session, ticket, adminId);
      result = await create(session);
    });
  } catch (error) {
    if (error.code === 11000) throw new ApiError(409, 'Upload ticket has already been used');
    throw error;
  } finally {
    await session.endSession();
  }
  return result;
}

export async function finalizeImage(req, res) {
  const { ticket, asset } = await verifyUploadedAsset(req.body?.uploadToken, req.admin._id);
  if (ticket.resourceType !== 'image') throw new ApiError(400, 'An image upload ticket is required');
  await consumeAndCreate(ticket, req.admin._id, async () => asset);
  res.status(200).json({ success: true, asset });
}

export async function finalizeVideo(req, res) {
  const { ticket, asset } = await verifyUploadedAsset(req.body?.uploadToken, req.admin._id);
  if (ticket.resourceType !== 'video') throw new ApiError(400, 'A video upload ticket is required');
  const meta = videoMeta(req.body);
  if (!meta.title) throw new ApiError(422, 'Video title is required');
  const video = await consumeAndCreate(ticket, req.admin._id, async (session) => {
    const [created] = await Video.create([{
      ...meta, ...asset, uploadStatus: 'ready',
    }], { session });
    await linkVideo(created, session);
    return created;
  });
  await log(req, 'uploaded', 'Video', video.title);
  res.status(201).json(video);
}

export async function finalizeVideoReplacement(req, res) {
  const { ticket, asset } = await verifyUploadedAsset(req.body?.uploadToken, req.admin._id);
  if (ticket.resourceType !== 'video') throw new ApiError(400, 'A video upload ticket is required');
  const session = await mongoose.startSession();
  let video;
  let oldAsset;
  try {
    await session.withTransaction(async () => {
      await consume(session, ticket, req.admin._id);
      video = await Video.findById(req.params.id).session(session);
      if (!video) throw new ApiError(404, 'Video not found');
      oldAsset = { publicId: video.publicId, resourceType: video.resourceType };
      video.set({
        ...asset,
        duration: asset.duration,
        uploadStatus: 'ready',
        uploadError: undefined,
      });
      await video.save({ session });
    });
  } catch (error) {
    if (error.code === 11000) throw new ApiError(409, 'Upload ticket has already been used');
    throw error;
  } finally {
    await session.endSession();
  }
  if (oldAsset?.publicId && oldAsset.publicId !== asset.publicId)
    await removeMedia(oldAsset.publicId, oldAsset.resourceType);
  await log(req, 'replaced file for', 'Video', video.title);
  res.json(video);
}
