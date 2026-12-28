import mongoose from 'mongoose';
import { slugify } from '../utils/http.js';

export const { Schema, model } = mongoose;
export const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name });
export const seo = { title: { type: String, maxlength: 120 }, description: { type: String, maxlength: 300 }, image: String };
export const status = { type: String, enum: ['draft', 'published'], default: 'draft', index: true };

export function slugPlugin(schema, { from = 'title' } = {}) {
  schema.add({ slug: { type: String, unique: true, required: true } });
  schema.pre('validate', function () {
    this.slug = slugify(this.slug || this[from]);
  });
}
