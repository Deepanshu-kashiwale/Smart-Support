import './env.js';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { databaseHealth } from './db.js';
import inquiryRoutes from './routes/inquiries.js';

const app = express();
const port = process.env.PORT || 4000;

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',').map((origin) => origin.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins }));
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

if (!process.env.DATABASE_URL) console.error('[api] Missing server environment variable: DATABASE_URL');

// Vercel imports this Express app as a function; Render/local Node run this file directly.
const currentFile = fileURLToPath(import.meta.url);
const invokedFile = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedFile === currentFile) app.listen(port, () => console.log(`[api] Listening on port ${port}`));

export default app;
