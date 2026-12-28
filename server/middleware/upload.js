import multer from 'multer';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import { ApiError } from '../utils/http.js';

export const UPLOAD_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');
export const TYPES = {
  image: { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/avif': '.avif' },
  video: { 'video/mp4': '.mp4', 'video/quicktime': '.mov', 'video/webm': '.webm' },
};
const make = (kind, maxMb) => multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, randomUUID() + TYPES[kind][file.mimetype]),
  }),
  limits: { fileSize: maxMb * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    TYPES[kind][file.mimetype] ? cb(null, true) : cb(new ApiError(415, `Unsupported ${kind} type: ${file.mimetype}`)),
}).single('file');

export const imageUpload = make('image', env.maxImageMb);
export const videoUpload = make('video', env.maxVideoMb);
