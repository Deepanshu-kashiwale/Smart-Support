import { Router } from 'express';
import { createInquiry, listInquiries, updateInquiryStatus } from '../db.js';
import { triageInquiry } from '../services/triage.js';

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const asInquiry = (row) => ({ _id: row.id, name: row.name, email: row.email, phone: row.phone, message: row.message, category: row.category, urgency: row.urgency, summary: row.summary, suggestedReply: row.suggested_reply, status: row.status, triageMode: row.triage_mode, createdAt: row.created_at, updatedAt: row.updated_at });

router.get('/', async (_req, res, next) => {
  try { const rows = await listInquiries(); res.json({ inquiries: rows.map(asInquiry) }); }
  catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, email, phone = '', message } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 1 || name.trim().length > 100 || typeof email !== 'string' || !emailPattern.test(email.trim()) || email.length > 254 || typeof phone !== 'string' || phone.length > 30 || typeof message !== 'string' || message.trim().length < 5 || message.trim().length > 5000) return res.status(400).json({ error: 'Please provide a name, valid email, optional phone, and a message (5–5000 characters).' });
    const result = await triageInquiry({ name: name.trim(), message: message.trim() });
    const saved = await createInquiry({ name: name.trim(), email: email.trim().toLowerCase(), phone: phone.trim(), message: message.trim(), category: result.category, urgency: result.urgency, summary: result.summary, suggested_reply: result.suggested_reply, triage_mode: result.triageMode });
    res.status(201).json({ inquiry: asInquiry(saved) });
  } catch (error) { next(error); }
});

router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!['New', 'Reviewed', 'Resolved'].includes(status)) return res.status(400).json({ error: 'Status must be New, Reviewed, or Resolved.' });
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(req.params.id)) return res.status(400).json({ error: 'Invalid inquiry ID.' });
    const updated = await updateInquiryStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: 'Inquiry not found.' });
    res.json({ inquiry: asInquiry(updated) });
  } catch (error) { next(error); }
});

export default router;
