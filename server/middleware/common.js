import { validationResult, matchedData } from 'express-validator';
import { ApiError } from '../utils/http.js';

// Removes operator-style keys so user input can never become a MongoDB query.
export function sanitize(req, res, next) {
  const clean = (o) => {
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) {
      if (k.startsWith('$') || k.includes('.') || k === '__proto__') delete o[k];
      else clean(o[k]);
    }
  };
  clean(req.body);
  next();
}
export const validate = (rules) => [...rules, (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty())
    throw new ApiError(422, 'Please check the highlighted fields', Object.fromEntries(result.array().map((e) => [e.path, e.msg])));
  req.valid = matchedData(req, { locations: ['body'] });
  next();
}];
export function notFound(req, res) { res.status(404).json({ message: 'Not found' }); }
export function errorHandler(err, req, res, _next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message;
  let details = err.details;
  if (err.name === 'ValidationError') {
    status = 422; message = 'Validation failed';
    details = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
  } else if (err.name === 'CastError') { status = 400; message = `Invalid value for ${err.path}`; }
  else if (err.code === 11000) { status = 409; message = `That ${Object.keys(err.keyValue || {})[0] || 'value'} is already in use`; }
  else if (err.name === 'MulterError') { status = 413; message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : err.message; }
  if (status >= 500) { console.error(err); message = 'Something went wrong on our side'; }
  res.status(status).json({ message, details });
}
