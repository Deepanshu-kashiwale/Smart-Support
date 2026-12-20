import '../src/env.js';
import { readFile } from 'node:fs/promises';
import pool from '../src/db.js';

try {
  const schema = await readFile(new URL('../schema.sql', import.meta.url), 'utf8');
  await pool.query(schema);
  console.log('[db] inquiries table and indexes are ready.');
} catch (error) {
  console.error('[db] Setup failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
