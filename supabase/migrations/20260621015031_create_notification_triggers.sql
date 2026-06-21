/*
# Create notification_triggers table for automated communication logging

1. New Tables
- `notification_triggers`
  - `id` (uuid, primary key)
  - `invoice_id` (uuid, references invoices)
  - `trigger_type` (text) - 'overdue_reminder', 'invoice_generated', 'payment_received'
  - `channel` (text) - 'email', 'telegram', 'whatsapp'
  - `status` (text) - 'sent', 'failed', 'simulated'
  - `recipient` (text) - email or phone number
  - `message_preview` (text)
  - `sent_at` (timestamptz)
  - `created_at` (timestamptz)

2. Security
- Enable RLS
- Allow authenticated CRUD
*/

CREATE TABLE IF NOT EXISTS notification_triggers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid REFERENCES invoices(id) ON DELETE CASCADE,
  trigger_type text NOT NULL CHECK (trigger_type IN ('overdue_reminder', 'invoice_generated', 'payment_received')),
  channel text NOT NULL CHECK (channel IN ('email', 'telegram', 'whatsapp')),
  status text NOT NULL DEFAULT 'simulated' CHECK (status IN ('sent', 'failed', 'simulated')),
  recipient text,
  message_preview text,
  sent_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notification_triggers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_notifications" ON notification_triggers;
CREATE POLICY "select_notifications" ON notification_triggers FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_notifications" ON notification_triggers;
CREATE POLICY "insert_notifications" ON notification_triggers FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "update_notifications" ON notification_triggers;
CREATE POLICY "update_notifications" ON notification_triggers FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "delete_notifications" ON notification_triggers;
CREATE POLICY "delete_notifications" ON notification_triggers FOR DELETE TO authenticated USING (true);
