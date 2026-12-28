import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/index.js';
import { ApiError } from '../utils/http.js';

export async function protect(req, res, next) {
  const token = req.cookies?.token;
  if (!token) throw new ApiError(401, 'Please sign in');
  let payload;
  try { payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] }); }
  catch { throw new ApiError(401, 'Session expired, please sign in again'); }
  const admin = await Admin.findById(payload.sub);
  if (!admin || admin.tokenVersion !== payload.v) throw new ApiError(401, 'Session expired, please sign in again');
  req.admin = admin;
  next();
}
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.admin.role)) throw new ApiError(403, 'You do not have permission to do this');
  next();
};
// CSRF defence on top of SameSite cookies: cross-site forms cannot set custom headers.
export function csrf(req, res, next) {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('x-requested-with') !== 'XMLHttpRequest')
    throw new ApiError(403, 'Missing request header');
  next();
}
