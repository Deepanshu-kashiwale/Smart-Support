import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });
import express from 'express';
import cors from 'cors';
import { databaseHealth } from './db.js';
import inquiryRoutes from './routes/inquiries.js';

const app = express();
const port = process.env.PORT || 4000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') || true }));
app.use(express.json({ limit: '32kb' }));
app.get('/api/health', async (_req, res) => {
  try { await databaseHealth(); res.json({ status: 'ok', database: 'connected' }); }
  catch { res.status(503).json({ status: 'error', database: 'disconnected' }); }
});
app.use('/api/inquiries', inquiryRoutes);
app.use((err, _req, res, _next) => {
  console.error('[api] Unhandled request error:', err.message);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error('[startup] SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
  process.exit(1);
}

app.listen(port, () => console.log(`[api] Listening on port ${port}`));
