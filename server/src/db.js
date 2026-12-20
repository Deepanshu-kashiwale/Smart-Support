import pg from 'pg';

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: process.env.VERCEL ? 3 : 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

export async function databaseHealth() {
  await pool.query('SELECT 1');
  return true;
}

export async function listInquiries() {
  const { rows } = await pool.query('SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 500');
  return rows;
}

export async function createInquiry(values) {
  const { rows } = await pool.query(`INSERT INTO inquiries (name, email, phone, message, category, urgency, summary, suggested_reply, triage_mode)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`, [values.name, values.email, values.phone, values.message, values.category, values.urgency, values.summary, values.suggested_reply, values.triage_mode]);
  return rows[0];
}

export async function updateInquiryStatus(id, status) {
  const { rows } = await pool.query('UPDATE inquiries SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *', [status, id]);
  return rows[0] || null;
}

export default pool;
