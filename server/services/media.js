import fs from 'node:fs/promises';
import path from 'node:path';
import cloudinary from '../config/cloudinary.js';
import { env, hasCloudinary } from '../config/env.js';
import { UPLOAD_DIR } from '../middleware/upload.js';
import { ApiError } from '../utils/http.js';

// Check the file's first bytes, because the browser-declared type can be forged.
async function assertSignature(file) {
  const handle = await fs.open(file.path);
  const b = Buffer.alloc(16);
  await handle.read(b, 0, 16, 0);
  await handle.close();
  const at = (i, s) => b.subarray(i, i + s.length).toString('latin1') === s;
  const ok = at(0, '\xff\xd8\xff') || at(0, '\x89PNG') || (at(0, 'RIFF') && at(8, 'WEBP'))
    || at(4, 'ftyp') || at(4, 'moov') || at(4, 'mdat') || at(4, 'wide') || at(0, '\x1a\x45\xdf\xa3');
  if (!ok) throw new ApiError(415, 'File content does not match a supported format');
}

// Uploads to Cloudinary. Without credentials (development only) files stay in /uploads.
export async function storeMedia(file, resourceType) {
  try {
    await assertSignature(file);
    if (!hasCloudinary) {
      return { url: `/uploads/${file.filename}`, publicId: `local:${file.filename}`, resourceType,
        bytes: file.size, format: path.extname(file.filename).slice(1) };
    }
    const r = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_large(file.path,
        { resource_type: resourceType, folder: 'ugc-agency', chunk_size: 6_000_000 },
        (err, out) => (err ? reject(err) : resolve(out)));
    });
    await fs.unlink(file.path);
    return { url: r.secure_url, publicId: r.public_id, resourceType, bytes: r.bytes, format: r.format,
      width: r.width, height: r.height, duration: r.duration,
      thumbnail: resourceType === 'video'
        ? cloudinary.url(r.public_id, { resource_type: 'video', format: 'jpg', secure: true, start_offset: '1' })
        : undefined };
  } catch (err) {
    await fs.unlink(file.path).catch(() => {});
    if (err instanceof ApiError) throw err;
    throw new ApiError(502, `Media upload failed: ${err.message || err.error?.message || 'unknown error'}`);
  }
}

export async function removeMedia(publicId, resourceType = 'image') {
  if (!publicId) return;
  try {
    if (publicId.startsWith('local:')) await fs.unlink(path.join(UPLOAD_DIR, path.basename(publicId.slice(6))));
    else if (hasCloudinary) await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true });
  } catch (err) {
    console.warn('Could not remove media', publicId, err.message);
  }
}
export const maxSizes = () => ({ videoMb: env.maxVideoMb, imageMb: env.maxImageMb });
