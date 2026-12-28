
import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import dns from 'node:dns';


export default app;

// Vercel deployment
// Local development server
dns.setServers(['8.8.8.8', '1.1.1.1']);
if (!process.env.VERCEL) {
  await connectDB();

  const server = app.listen(
    env.port,
    '0.0.0.0',
    () => {
      console.log(`API listening on port ${env.port}`);
    }
  );

  server.requestTimeout = 15 * 60_000;
}
