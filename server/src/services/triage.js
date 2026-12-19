const categories = ['Sales', 'Support', 'Appointment', 'Billing', 'Spam'];
const urgencies = ['Low', 'Medium', 'High'];

function fallback(message, name) {
  const clean = message.replace(/\s+/g, ' ').trim();
  return { category: 'Needs Manual Review', urgency: 'Medium', summary: clean.length > 110 ? `${clean.slice(0, 107).trimEnd()}…` : clean, suggested_reply: `Hi ${name}, thanks for reaching out. We’ve received your message and a team member will review it and get back to you soon.` };
}

function parseTriage(raw) {
  const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const parsed = JSON.parse(text);
  const keys = parsed && Object.keys(parsed).sort().join(',');
  if (!parsed || keys !== 'category,suggested_reply,summary,urgency' || !categories.includes(parsed.category) || !urgencies.includes(parsed.urgency) || typeof parsed.summary !== 'string' || !parsed.summary.trim() || typeof parsed.suggested_reply !== 'string' || !parsed.suggested_reply.trim()) throw new Error('LLM response did not match the required schema');
  return { ...parsed, summary: parsed.summary.trim().slice(0, 300), suggested_reply: parsed.suggested_reply.trim().slice(0, 1000) };
}

export async function triageInquiry({ name, message }) {
  const safe = fallback(message, name);
  if (!process.env.GEMINI_API_KEY) {
    console.warn('[triage] GEMINI_API_KEY is not configured; saving inquiry for manual review.');
    return { ...safe, triageMode: 'fallback' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`, {
      method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: 'Classify customer inquiries. Return only a valid JSON object with exactly these fields: category (Sales, Support, Appointment, Billing, Spam), urgency (Low, Medium, High), summary (one short sentence), suggested_reply (polite concise draft). Do not use markdown.' }] }, contents: [{ role: 'user', parts: [{ text: `Customer name: ${name}\nInquiry: ${message}` }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } })
    });
    if (!response.ok) throw new Error(`Gemini returned HTTP ${response.status}`);
    const data = await response.json();
    const output = data.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('');
    if (!output) throw new Error('Gemini returned an empty response');
    return { ...parseTriage(output), triageMode: 'ai' };
  } catch (error) {
    console.warn(`[triage] ${error.name === 'AbortError' ? 'LLM request timed out' : 'LLM request failed'}; saving fallback.`, error.message);
    return { ...safe, triageMode: 'fallback' };
  } finally { clearTimeout(timer); }
}
