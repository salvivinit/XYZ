// Usage: node scripts/add-user.js email password [admin|editor]
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Admin } from '../models/index.js';

const [email, password, role = 'editor'] = process.argv.slice(2);
if (!email || !password || password.length < 10) { console.error('Provide an email and a password of 10+ characters'); process.exit(1); }
await connectDB();
await Admin.create({ name: email.split('@')[0], email, role, password: await bcrypt.hash(password, 12) });
console.log(`Created ${role} ${email}`);
await mongoose.disconnect();
