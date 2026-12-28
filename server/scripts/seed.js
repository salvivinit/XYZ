// Creates the first admin and starter content. Safe to run again: existing records are kept.

import dns from 'node:dns';


dns.setServers(['8.8.8.8', '1.1.1.1']);

import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Admin, Category, FAQ, Service, SiteSettings } from '../models/index.js';
import { slugify } from '../utils/http.js';
import { defaults } from './content.js';


const { SEED_ADMIN_EMAIL: email, SEED_ADMIN_PASSWORD: password } = process.env;
if (!email || !password || password.length < 10) {
  console.error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (10+ characters) in .env');
  process.exit(1);
}
await connectDB();
if (!(await Admin.exists({ email: email.toLowerCase() })))
  await Admin.create({ name: 'Administrator', email, password: await bcrypt.hash(password, 12) });

for (const [type, names] of Object.entries(defaults.categories))
  for (const name of names)
    if (!(await Category.exists({ slug: slugify(name) }))) await Category.create({ name, type });

for (const [order, [title, summary]] of defaults.services.entries())
  if (!(await Service.exists({ slug: slugify(title) })))
    await Service.create({ title, summary, description: summary, order, status: 'published',
      benefits: defaults.benefits, features: defaults.features, process: defaults.settings.process });

if (!(await FAQ.exists({})))
  await FAQ.create(defaults.faqs.map(([category, question, answer], order) => ({ category, question, answer, order, status: 'published' })));

if (!(await SiteSettings.exists({ key: 'main' }))) await SiteSettings.create({ key: 'main', data: defaults.settings });

console.log('Seed complete');
await mongoose.disconnect();
