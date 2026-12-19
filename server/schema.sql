CREATE TABLE IF NOT EXISTS inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  message VARCHAR(5000) NOT NULL,
  category VARCHAR(32) NOT NULL CHECK (category IN ('Sales', 'Support', 'Appointment', 'Billing', 'Spam', 'Needs Manual Review')),
  urgency VARCHAR(8) NOT NULL CHECK (urgency IN ('Low', 'Medium', 'High')),
  summary VARCHAR(300) NOT NULL,
  suggested_reply VARCHAR(1000) NOT NULL,
  status VARCHAR(8) NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Reviewed', 'Resolved')),
  triage_mode VARCHAR(8) NOT NULL DEFAULT 'ai' CHECK (triage_mode IN ('ai', 'fallback')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE public.inquiries TO service_role;
CREATE INDEX IF NOT EXISTS inquiries_created_at_idx ON inquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS inquiries_status_idx ON inquiries (status);
