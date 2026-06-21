/*
# Seed transactions for Vriddhi Capital

Income and expense transactions with proper date casting.
*/

-- Income transactions
INSERT INTO transactions (type, amount, category_id, description, transaction_date, client_id, payment_status, payment_method)
SELECT 'income', v.amount, cat.id, v.description, v.tdate::date, c.id, v.status, v.method
FROM (VALUES
  (450000, 'Product Sales', 'Q1 Software License - Acme Innovations', '2025-01-15', 'Acme Innovations Pvt Ltd', 'completed', 'Bank Transfer'),
  (125000, 'Services', 'Web Development Project - Global Tech', '2025-01-20', 'Global Tech Solutions', 'completed', 'Bank Transfer'),
  (85000, 'Consulting', 'Cloud Migration Consulting - Sunrise Digital', '2025-01-25', 'Sunrise Digital Media', 'completed', 'UPI'),
  (220000, 'Subscription Revenue', 'Annual SaaS Subscription - Pinnacle', '2025-02-01', 'Pinnacle Software Inc', 'completed', 'Bank Transfer'),
  (95000, 'Product Sales', 'Mobile App License - Nova Systems', '2025-02-10', 'Nova Systems Ltd', 'completed', 'Bank Transfer'),
  (180000, 'Services', 'API Integration Services - Quantum Analytics', '2025-02-15', 'Quantum Analytics', 'completed', 'Bank Transfer'),
  (65000, 'Consulting', 'Security Audit - Stellar Infotech', '2025-02-20', 'Stellar Infotech', 'completed', 'UPI'),
  (310000, 'Subscription Revenue', 'Enterprise Plan - Vertex Cloud', '2025-03-01', 'Vertex Cloud Services', 'completed', 'Bank Transfer'),
  (145000, 'Product Sales', 'Custom Dashboard License - Acme Innovations', '2025-03-10', 'Acme Innovations Pvt Ltd', 'completed', 'Bank Transfer'),
  (78000, 'Licensing', 'White-label License - Global Tech', '2025-03-15', 'Global Tech Solutions', 'completed', 'Bank Transfer'),
  (520000, 'Product Sales', 'Enterprise Software Bundle - Nova Systems', '2025-04-01', 'Nova Systems Ltd', 'completed', 'Bank Transfer'),
  (110000, 'Services', 'DevOps Consulting - Pinnacle Software', '2025-04-10', 'Pinnacle Software Inc', 'completed', 'UPI'),
  (67000, 'Consulting', 'Data Analytics Workshop - Sunrise Digital', '2025-04-15', 'Sunrise Digital Media', 'completed', 'Bank Transfer'),
  (280000, 'Subscription Revenue', 'Multi-year SaaS Deal - Quantum Analytics', '2025-05-01', 'Quantum Analytics', 'completed', 'Bank Transfer'),
  (135000, 'Product Sales', 'AI Module License - Stellar Infotech', '2025-05-10', 'Stellar Infotech', 'completed', 'Bank Transfer'),
  (195000, 'Services', 'Full Stack Development - Vertex Cloud', '2025-05-15', 'Vertex Cloud Services', 'pending', 'Bank Transfer'),
  (88000, 'Consulting', 'Performance Optimization - Acme Innovations', '2025-06-01', 'Acme Innovations Pvt Ltd', 'pending', 'Bank Transfer'),
  (420000, 'Subscription Revenue', 'Platform Renewal - Global Tech', '2025-06-10', 'Global Tech Solutions', 'pending', 'Bank Transfer'),
  (72000, 'Licensing', 'SDK License - Nova Systems', '2025-06-15', 'Nova Systems Ltd', 'pending', 'UPI'),
  (155000, 'Other Income', 'Training Program Revenue', '2025-06-20', NULL, 'completed', 'Bank Transfer'),
  (230000, 'Product Sales', 'Q2 License Renewal - Pinnacle Software', '2025-06-25', 'Pinnacle Software Inc', 'pending', 'Bank Transfer'),
  (98000, 'Services', 'Maintenance Contract - Sunrise Digital', '2025-06-28', 'Sunrise Digital Media', 'pending', 'Bank Transfer'),
  (340000, 'Subscription Revenue', 'Annual Renewal - Vertex Cloud', '2025-06-29', 'Vertex Cloud Services', 'pending', 'Bank Transfer'),
  (112000, 'Consulting', 'Strategy Session - Quantum Analytics', '2025-06-30', 'Quantum Analytics', 'pending', 'Bank Transfer'),
  (187000, 'Product Sales', 'Module Upgrade - Stellar Infotech', '2025-06-30', 'Stellar Infotech', 'pending', 'Bank Transfer')
) AS v(amount, cat_name, description, tdate, client_name, status, method)
JOIN income_categories cat ON cat.name = v.cat_name
LEFT JOIN clients c ON c.name = v.client_name;

-- Expense transactions
INSERT INTO transactions (type, amount, category_id, description, transaction_date, vendor_id, payment_status, payment_method)
SELECT 'expense', v.amount, cat.id, v.description, v.tdate::date, vnd.id, v.status, v.method
FROM (VALUES
  (280000, 'Salaries', 'January Salary Payout', '2025-01-31', NULL, 'completed', 'Bank Transfer'),
  (85000, 'Rent', 'Q1 Office Rent - Cyber City', '2025-01-05', NULL, 'completed', 'Bank Transfer'),
  (45000, 'Marketing', 'Google Ads Campaign Q1', '2025-01-10', 'Google Cloud India', 'completed', 'Credit Card'),
  (12000, 'Utilities', 'January Electricity & Internet', '2025-01-25', NULL, 'completed', 'UPI'),
  (65000, 'Vendor Payments', 'AWS Cloud Infrastructure Jan', '2025-01-15', 'AWS India Pvt Ltd', 'completed', 'Bank Transfer'),
  (280000, 'Salaries', 'February Salary Payout', '2025-02-28', NULL, 'completed', 'Bank Transfer'),
  (18000, 'Software/Tools', 'Zoho CRM Annual Subscription', '2025-02-05', 'Zoho Corporation', 'completed', 'Credit Card'),
  (35000, 'Marketing', 'LinkedIn Ads Campaign', '2025-02-12', NULL, 'completed', 'Credit Card'),
  (22000, 'Travel', 'Client Visit - Mumbai', '2025-02-18', NULL, 'completed', 'UPI'),
  (72000, 'Vendor Payments', 'AWS Cloud Infrastructure Feb', '2025-02-15', 'AWS India Pvt Ltd', 'completed', 'Bank Transfer'),
  (280000, 'Salaries', 'March Salary Payout', '2025-03-31', NULL, 'completed', 'Bank Transfer'),
  (85000, 'Rent', 'Q2 Office Rent - Cyber City', '2025-04-05', NULL, 'completed', 'Bank Transfer'),
  (25000, 'Marketing', 'Facebook/Instagram Ads', '2025-03-10', NULL, 'completed', 'Credit Card'),
  (15000, 'Office Supplies', 'New Workstation Furniture', '2025-03-15', NULL, 'completed', 'UPI'),
  (68000, 'Vendor Payments', 'AWS Cloud Infrastructure Mar', '2025-03-15', 'AWS India Pvt Ltd', 'completed', 'Bank Transfer'),
  (280000, 'Salaries', 'April Salary Payout', '2025-04-30', NULL, 'completed', 'Bank Transfer'),
  (22000, 'Software/Tools', 'Freshdesk Subscription Renewal', '2025-04-08', 'Freshworks Inc', 'completed', 'Credit Card'),
  (42000, 'Marketing', 'Content Marketing Campaign', '2025-04-15', NULL, 'completed', 'Credit Card'),
  (18000, 'Travel', 'Tech Conference - Bangalore', '2025-04-20', NULL, 'completed', 'UPI'),
  (70000, 'Vendor Payments', 'AWS Cloud Infrastructure Apr', '2025-04-15', 'AWS India Pvt Ltd', 'completed', 'Bank Transfer'),
  (280000, 'Salaries', 'May Salary Payout', '2025-05-31', NULL, 'completed', 'Bank Transfer'),
  (85000, 'Rent', 'Q3 Office Rent - Cyber City', '2025-05-05', NULL, 'completed', 'Bank Transfer'),
  (38000, 'Marketing', 'SEO & Content Strategy', '2025-05-12', NULL, 'completed', 'Credit Card'),
  (14000, 'Utilities', 'May Electricity & Internet', '2025-05-25', NULL, 'completed', 'UPI'),
  (75000, 'Vendor Payments', 'AWS Cloud Infrastructure May', '2025-05-15', 'AWS India Pvt Ltd', 'completed', 'Bank Transfer'),
  (280000, 'Salaries', 'June Salary Payout', '2025-06-30', NULL, 'completed', 'Bank Transfer'),
  (32000, 'Software/Tools', 'GitHub Enterprise License', '2025-06-05', NULL, 'completed', 'Credit Card'),
  (48000, 'Marketing', 'Product Launch Campaign', '2025-06-10', NULL, 'completed', 'Credit Card'),
  (16000, 'Travel', 'Client Onboarding - Chennai', '2025-06-18', NULL, 'completed', 'UPI'),
  (78000, 'Vendor Payments', 'AWS Cloud Infrastructure Jun', '2025-06-15', 'AWS India Pvt Ltd', 'completed', 'Bank Transfer')
) AS v(amount, cat_name, description, tdate, vendor_name, status, method)
JOIN expense_categories cat ON cat.name = v.cat_name
LEFT JOIN vendors vnd ON vnd.name = v.vendor_name;
