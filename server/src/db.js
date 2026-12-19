const tableUrl = () => `${process.env.SUPABASE_URL?.replace(/\/$/, '')}/rest/v1/inquiries`;

function headers(extra = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...extra };
}

async function request(url, options = {}) {
  const response = await fetch(url, { ...options, headers: headers(options.headers) });
  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new Error(`Supabase request failed (${response.status}): ${details.slice(0, 300)}`);
  }
  return response.status === 204 ? [] : response.json();
}

export async function databaseHealth() {
  await request(`${tableUrl()}?select=id&limit=1`);
  return true;
}

export async function listInquiries() {
  return request(`${tableUrl()}?select=*&order=created_at.desc&limit=500`);
}

export async function createInquiry(values) {
  const [row] = await request(tableUrl(), { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(values) });
  return row;
}

export async function updateInquiryStatus(id, status) {
  const rows = await request(`${tableUrl()}?id=eq.${encodeURIComponent(id)}&select=*`, {
    method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ status, updated_at: new Date().toISOString() })
  });
  return rows[0] || null;
}
