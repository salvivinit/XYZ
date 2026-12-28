import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';

export default app;

// Vercel detects the default-exported Express app. Local development keeps
// the conventional long-running HTTP server.
if (!process.env.VERCEL) {
  await connectDB();
  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(`API listening on port ${env.port}`);
  });
  server.requestTimeout = 15 * 60_000;
}
