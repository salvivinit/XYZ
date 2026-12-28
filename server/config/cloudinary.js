import { v2 as cloudinary } from 'cloudinary';
import { env, hasCloudinary } from './env.js';

if (hasCloudinary) cloudinary.config({ ...env.cloudinary, secure: true });
export default cloudinary;
