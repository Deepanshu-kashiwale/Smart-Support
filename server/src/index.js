import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });
import express from 'express';
import cors from 'cors';
import { databaseHealth } from './db.js';
import inquiryRoutes from './routes/inquiries.js';

const app = express();
const port = process.env.PORT || 4000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') || true }));
app.use(express.json({ limit: '32kb' }));
app.get('/', (_req, res) => res.json({
  service: 'Kindred Support API',
  message: 'API is running.',
  endpoints: { health: '/api/health', inquiries: '/api/inquiries' }
}));
app.get('/api/health', async (_req, res) => {
  try { await databaseHealth(); res.json({ status: 'ok', database: 'connected' }); }
  catch { res.status(503).json({ status: 'error', database: 'disconnected' }); }
});
app.use('/api/inquiries', inquiryRoutes);
app.use((err, _req, res, _next) => {
  console.error('[api] Unhandled request error:', err.message);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

const missingConfig = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'].filter((key) => !process.env[key]);
if (missingConfig.length) console.error(`[api] Missing server environment variables: ${missingConfig.join(', ')}`);

// Vercel imports this Express app as a function; Render/local Node run this file directly.
const currentFile = fileURLToPath(import.meta.url);
const invokedFile = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedFile === currentFile) app.listen(port, () => console.log(`[api] Listening on port ${port}`));

export default app;
