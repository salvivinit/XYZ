import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import cloudinary from '../config/cloudinary.js';
import { env, hasCloudinary } from '../config/env.js';
import { ApiError } from '../utils/http.js';

export const ALLOWED_TYPES = {
  image: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
  video: ['mp4', 'mov', 'webm'],
};

export function createUploadSignature(resourceType, adminId) {
  if (!hasCloudinary) throw new ApiError(503, 'Cloudinary is not configured');
  if (!ALLOWED_TYPES[resourceType]) throw new ApiError(400, 'Invalid upload resource type');
  if (!adminId) throw new ApiError(401, 'Authentication required');

  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `ugc-agency/${randomUUID()}`;
  const jti = randomUUID();
  const allowedFormats = ALLOWED_TYPES[resourceType];
  const params = { timestamp, public_id: publicId, allowed_formats: allowedFormats.join(','), overwrite: false };
  const signature = cloudinary.utils.api_sign_request(params, env.cloudinary.api_secret);
  const uploadToken = jwt.sign(
    { purpose: 'cloudinary-upload', resourceType, publicId, jti, sub: String(adminId) },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '15m' }
  );

  return {
    cloudName: env.cloudinary.cloud_name,
    apiKey: env.cloudinary.api_key,
    timestamp,
    publicId,
    signature,
    uploadToken,
    resourceType,
    allowedFormats,
    maxBytes: (resourceType === 'video' ? env.maxVideoMb : env.maxImageMb) * 1024 * 1024,
  };
}

export async function verifyUploadedAsset(uploadToken, adminId) {
  if (!uploadToken) throw new ApiError(400, 'Upload ticket is required');
  let ticket;
  try {
    ticket = jwt.verify(uploadToken, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new ApiError(401, 'Invalid or expired upload ticket');
  }
  if (
    ticket.purpose !== 'cloudinary-upload' ||
    ticket.sub !== String(adminId) ||
    !ALLOWED_TYPES[ticket.resourceType] ||
    typeof ticket.publicId !== 'string' ||
    !/^ugc-agency\/[a-f0-9-]{36}$/.test(ticket.publicId) ||
    typeof ticket.jti !== 'string' ||
    !ticket.jti
  ) throw new ApiError(401, 'Invalid upload ticket');

  let asset;
  try {
    asset = await cloudinary.api.resource(ticket.publicId, {
      resource_type: ticket.resourceType,
      type: 'upload',
    });
  } catch {
    throw new ApiError(400, 'Uploaded Cloudinary asset not found');
  }

  const maxBytes = (ticket.resourceType === 'video' ? env.maxVideoMb : env.maxImageMb) * 1024 * 1024;
  if (
    asset.public_id !== ticket.publicId ||
    asset.resource_type !== ticket.resourceType ||
    !ALLOWED_TYPES[ticket.resourceType].includes(String(asset.format).toLowerCase()) ||
    !Number.isFinite(asset.bytes) || asset.bytes <= 0 || asset.bytes > maxBytes ||
    !asset.secure_url?.startsWith('https://')
  ) {
    // Remove rejected files so oversized or otherwise invalid uploads do not linger.
    await cloudinary.uploader.destroy(ticket.publicId, { resource_type: ticket.resourceType, invalidate: true }).catch(() => {});
    throw new ApiError(400, 'Uploaded asset failed security validation');
  }

  return {
    ticket,
    asset: {
      url: asset.secure_url,
      publicId: asset.public_id,
      resourceType: asset.resource_type,
      bytes: asset.bytes,
      format: asset.format,
      width: asset.width,
      height: asset.height,
      duration: asset.duration,
      thumbnail: asset.resource_type === 'video'
        ? cloudinary.url(asset.public_id, { resource_type: 'video', format: 'jpg', secure: true, start_offset: '1' })
        : asset.secure_url,
    },
  };
}
