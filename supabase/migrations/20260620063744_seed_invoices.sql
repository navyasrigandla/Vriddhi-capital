/*
# Seed invoices for Vriddhi Capital
*/

INSERT INTO invoices (invoice_number, client_id, invoice_date, due_date, subtotal, cgst_amount, sgst_amount, igst_amount, total_amount, status, is_recurring, notes)
SELECT 
  v.inv_num,
  c.id,
  v.inv_date::date,
  v.due_date::date,
  v.subtotal,
  v.cgst,
  v.sgst,
  v.igst,
  v.total,
  v.status,
  v.recurring,
  v.notes
FROM (VALUES
  ('INV-2025-0001', 'Acme Innovations Pvt Ltd', '2025-01-15', '2025-02-15', 381356, 0, 0, 76271, 457627, 'paid', false, 'Q1 Software License'),
  ('INV-2025-0002', 'Global Tech Solutions', '2025-01-20', '2025-02-20', 105932, 0, 0, 21186, 127118, 'paid', false, 'Web Development Project'),
  ('INV-2025-0003', 'Sunrise Digital Media', '2025-01-25', '2025-02-25', 72034, 0, 0, 14407, 86441, 'paid', false, 'Cloud Migration Consulting'),
  ('INV-2025-0004', 'Pinnacle Software Inc', '2025-02-01', '2025-03-01', 186441, 0, 0, 37288, 223729, 'paid', true, 'Annual SaaS Subscription - Recurring'),
  ('INV-2025-0005', 'Nova Systems Ltd', '2025-02-10', '2025-03-10', 80508, 0, 0, 16102, 96610, 'sent', false, 'Mobile App License'),
  ('INV-2025-0006', 'Quantum Analytics', '2025-02-15', '2025-03-15', 152542, 0, 0, 30508, 183051, 'sent', false, 'API Integration Services'),
  ('INV-2025-0007', 'Stellar Infotech', '2025-02-20', '2025-03-20', 55085, 4407, 4407, 0, 63898, 'overdue', false, 'Security Audit'),
  ('INV-2025-0008', 'Vertex Cloud Services', '2025-03-01', '2025-04-01', 262712, 0, 0, 52542, 315254, 'sent', true, 'Enterprise Plan - Recurring'),
  ('INV-2025-0009', 'Acme Innovations Pvt Ltd', '2025-03-10', '2025-04-10', 122881, 0, 0, 24576, 147458, 'draft', false, 'Custom Dashboard License'),
  ('INV-2025-0010', 'Global Tech Solutions', '2025-03-15', '2025-04-15', 66102, 0, 0, 13220, 79322, 'overdue', false, 'White-label License')
) AS v(inv_num, client_name, inv_date, due_date, subtotal, cgst, sgst, igst, total, status, recurring, notes)
JOIN clients c ON c.name = v.client_name
ON CONFLICT (invoice_number) DO NOTHING;

-- Invoice items
WITH invs AS (SELECT id, invoice_number FROM invoices)
INSERT INTO invoice_items (invoice_id, description, hsn_sac_code, quantity, unit_price, gst_rate, amount)
SELECT i.id, item_desc, hsn, qty, price, gst, amt
FROM (VALUES
  ('INV-2025-0001', 'Enterprise Software License Q1', '998313', 1, 381356, 18, 381356),
  ('INV-2025-0002', 'Web Development Services', '998314', 1, 105932, 18, 105932),
  ('INV-2025-0003', 'Cloud Migration Consulting', '998311', 40, 1801, 18, 72034),
  ('INV-2025-0004', 'SaaS Platform Annual Subscription', '998313', 1, 186441, 18, 186441),
  ('INV-2025-0005', 'Mobile App License', '998313', 1, 80508, 18, 80508),
  ('INV-2025-0006', 'API Integration Services', '998314', 1, 152542, 18, 152542),
  ('INV-2025-0007', 'Security Audit Services', '998311', 1, 55085, 18, 55085),
  ('INV-2025-0008', 'Enterprise Cloud Plan', '998313', 1, 262712, 18, 262712),
  ('INV-2025-0009', 'Custom Dashboard License', '998313', 1, 122881, 18, 122881),
  ('INV-2025-0010', 'White-label Software License', '998313', 1, 66102, 18, 66102)
) AS v(inv_num, item_desc, hsn, qty, price, gst, amt)
JOIN invs i ON i.invoice_number = v.inv_num;
