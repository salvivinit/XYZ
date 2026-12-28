import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/index.js';
import { ApiError } from '../utils/http.js';
import { log } from '../services/activity.js';

const cookie = { httpOnly: true, secure: env.prod, sameSite: env.cookieSameSite, path: '/' };
const DUMMY = bcrypt.hashSync('timing-equaliser', 12);
const view = (a) => ({ id: a.id, name: a.name, email: a.email, role: a.role });

export async function login(req, res) {
  const { email, password } = req.valid;
  const admin = await Admin.findOne({ email: email.toLowerCase() }).select('+password');
  const ok = await bcrypt.compare(password, admin?.password || DUMMY);
  if (!admin || !ok) throw new ApiError(401, 'Incorrect email or password');
  const token = jwt.sign({ sub: admin.id, v: admin.tokenVersion }, env.jwtSecret, { expiresIn: '8h' });
  res.cookie('token', token, { ...cookie, maxAge: 8 * 3600 * 1000 });
  req.admin = admin;
  await log(req, 'signed in', 'Admin', admin.email);
  res.json(view(admin));
}
export async function logout(req, res) {
  await Admin.updateOne({ _id: req.admin._id }, { $inc: { tokenVersion: 1 } }); // revokes existing tokens
  res.clearCookie('token', cookie).json({ message: 'Signed out' });
}
export const me = (req, res) => res.json(view(req.admin));
