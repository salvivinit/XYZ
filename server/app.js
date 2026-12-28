
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import routes from './routes/index.js';
import { csrf } from './middleware/auth.js';
import {
  errorHandler,
  notFound,
  sanitize
} from './middleware/common.js';
import { UPLOAD_DIR } from './middleware/upload.js';
import { robots, sitemap } from './controllers/site.js';
import { renderPage } from './services/seo.js';

const dist = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'client',
  'dist'
);

const app = express();

app.set('trust proxy', 1);

// CORS CONFIGURATION
const allowedOrigins = [
  'http://localhost:5173',

  // Main Vercel frontend URL
  'https://ugc-agency-frontend1.vercel.app',

  // Actual Vercel deployment URL from runtime logs
  'https://ugc-agency-frontend1-fzmgzfkjx-salvivinits-projects.vercel.app',

  // Environment-configured frontend URL
  env.clientUrl
]
  .filter(Boolean)
  .map(origin => origin.replace(/\/$/, ''));

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = origin.replace(/\/$/, '');

    if (allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    console.error('CORS blocked for origin:', origin);

    return callback(
      new Error(`CORS blocked for origin: ${origin}`)
    );
  },

  credentials: true,

  methods: [
    'GET',
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
    'OPTIONS'
  ],

  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-CSRF-Token',
    'X-Requested-With'
  ]
}));

// SECURITY HEADERS
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      'img-src': ["'self'", 'data:', 'blob:', 'https:'],
      'media-src': [
        "'self'",
        'blob:',
        'https://res.cloudinary.com'
      ],
      'connect-src': [
        "'self'",
        'https://api.cloudinary.com'
      ],
      'frame-src': ['https://www.google.com'],
      'upgrade-insecure-requests': env.prod ? [] : null,
    }
  }
}));

app.use(compression());

// BODY PARSING
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(sanitize);

// STATIC UPLOADS
app.use(
  '/uploads',
  express.static(UPLOAD_DIR, {
    maxAge: '7d',
    index: false
  })
);

// HEALTH CHECK
app.get('/api/health', async (req, res, next) => {
  try {
    await connectDB();

    res.json({
      ok: true,
      database: 'connected'
    });
  } catch (error) {
    next(error);
  }
});

// DATABASE CONNECTION
let dbConnection;

app.use(async (req, res, next) => {
  try {
    dbConnection ||= connectDB().catch((error) => {
      dbConnection = undefined;
      throw error;
    });

    await dbConnection;
    next();
  } catch (error) {
    next(error);
  }
});

// SEO ROUTES
app.get('/robots.txt', robots);
app.get('/sitemap.xml', sitemap);

// API ROUTES
app.use(
  '/api/v1',
  rateLimit({
    windowMs: 60_000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false
  }),
  csrf,
  routes
);

app.use('/api', notFound);

// FRONTEND STATIC FILES
if (fs.existsSync(dist)) {
  const template = fs.readFileSync(
    path.join(dist, 'index.html'),
    'utf8'
  );

  app.use(
    express.static(dist, {
      index: false,
      maxAge: '1y',
      immutable: true
    })
  );

  app.get(/.*/, async (req, res) => {
    if (path.extname(req.path)) {
      return res.status(404).end();
    }

    const { html, status } = await renderPage(
      template,
      req.path.replace(/(.)\/$/, '$1')
    );

    res
      .status(status)
      .set('Cache-Control', 'no-cache')
      .send(html);
  });
}

// ERROR HANDLING
app.use(errorHandler);

export default app;
