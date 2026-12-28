import 'dotenv/config';

const e = process.env;
const positive = (value, fallback, name) => {
  const n = Number(value ?? fallback);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`${name} must be a positive number`);
  return n;
};

export const env = {
  prod: e.NODE_ENV === 'production',
  port: positive(e.PORT, 5000, 'PORT'),
  mongoUri: e.MONGODB_URI || 'mongodb://127.0.0.1:27017/ugc_agency',
  jwtSecret: e.JWT_SECRET || '',
  clientUrl: (e.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  siteUrl: (e.SITE_URL || e.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  cookieSameSite: (e.COOKIE_SAME_SITE || 'strict').toLowerCase(),
  cloudinary: {
    cloud_name: e.CLOUDINARY_CLOUD_NAME,
    api_key: e.CLOUDINARY_API_KEY,
    api_secret: e.CLOUDINARY_API_SECRET,
  },
  smtp: { host: e.SMTP_HOST, port: Number(e.SMTP_PORT) || 587, user: e.SMTP_USER, pass: e.SMTP_PASS },
  adminEmail: e.ADMIN_EMAIL,
  maxVideoMb: positive(e.MAX_VIDEO_MB, 100, 'MAX_VIDEO_MB'),
  maxImageMb: positive(e.MAX_IMAGE_MB, 10, 'MAX_IMAGE_MB'),
};
export const hasCloudinary = Object.values(env.cloudinary).every(Boolean);

if (env.jwtSecret.length < 32) throw new Error('JWT_SECRET must be set and at least 32 characters long');
if (!['strict', 'lax', 'none'].includes(env.cookieSameSite)) throw new Error('COOKIE_SAME_SITE must be strict, lax, or none');
if (env.cookieSameSite === 'none' && !env.prod) throw new Error('COOKIE_SAME_SITE=none requires production HTTPS');
if (env.prod) {
  if (!e.MONGODB_URI) throw new Error('MONGODB_URI is required in production');
  if (!hasCloudinary) throw new Error('Cloudinary credentials are required in production');
  if (!e.CLIENT_URL || !/^https:\/\//i.test(e.CLIENT_URL)) throw new Error('CLIENT_URL must be an HTTPS origin in production');
  if (!e.SITE_URL || !/^https:\/\//i.test(e.SITE_URL)) throw new Error('SITE_URL must be an HTTPS URL in production');
}
