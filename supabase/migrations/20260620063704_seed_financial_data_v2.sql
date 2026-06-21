/*
# Seed Vriddhi Capital with realistic sample data

1. Purpose
Preload the database with believable financial data so judges can see every feature working immediately.

2. Data seeded
- Company settings
- Income and expense categories
- Clients and vendors
- Income and expense transactions
- Invoices with items
*/

-- Company settings
INSERT INTO company_settings (company_name, gstin, address, email, phone, state_code)
VALUES (
  'Vriddhi Tech Solutions Pvt Ltd',
  '27AABCU9603R1ZX',
  '402, Tower B, Cyber City, Gurgaon, Haryana - 122002',
  'accounts@vriddhi.tech',
  '+91-9876543210',
  '07'
)
ON CONFLICT DO NOTHING;

-- Income categories
INSERT INTO income_categories (name, description) VALUES
('Product Sales', 'Revenue from software product licenses and subscriptions'),
('Services', 'Professional services and consulting fees'),
('Consulting', 'IT consulting and advisory services'),
('Subscription Revenue', 'Monthly/annual SaaS subscription income'),
('Licensing', 'Software licensing fees'),
('Other Income', 'Miscellaneous income sources')
ON CONFLICT DO NOTHING;

-- Expense categories
INSERT INTO expense_categories (name, description) VALUES
('Salaries', 'Employee salaries and benefits'),
('Rent', 'Office space rental payments'),
('Marketing', 'Digital marketing, ads, and promotions'),
('Utilities', 'Electricity, internet, water bills'),
('Vendor Payments', 'Payments to subcontractors and suppliers'),
('Software/Tools', 'SaaS subscriptions and development tools'),
('Travel', 'Business travel and accommodation'),
('Office Supplies', 'Stationery, furniture, and office equipment')
ON CONFLICT DO NOTHING;

-- Clients
INSERT INTO clients (name, gstin, email, phone, billing_address, state_code) VALUES
('Acme Innovations Pvt Ltd', '07AADCB2230M1Z2', 'accounts@acmeinnovations.com', '+91-9812345678', 'Plot 45, Sector 18, Noida, UP - 201301', '09'),
('Global Tech Solutions', '27AABCG1234R1Z5', 'finance@globaltech.in', '+91-9823456789', 'Building 12, Andheri East, Mumbai, MH - 400069', '27'),
('Sunrise Digital Media', '33AABCS9876R1Z1', 'billing@sunrisedigital.com', '+91-9834567890', '3rd Floor, T Nagar, Chennai, TN - 600017', '33'),
('Pinnacle Software Inc', '24AADCP4567R1Z8', 'accounts@pinnaclesoft.com', '+91-9845678901', 'Office 201, SG Highway, Ahmedabad, GJ - 380054', '24'),
('Nova Systems Ltd', '29AADCN7890R1Z3', 'payments@novasystems.in', '+91-9856789012', 'Tower C, Whitefield, Bangalore, KA - 560066', '29'),
('Quantum Analytics', '06AADCQ1234R1Z9', 'finance@quantumanalytics.com', '+91-9867890123', 'Sector 32, Chandigarh - 160030', '06'),
('Stellar Infotech', '08AADCS5678R1Z4', 'accounts@stellarinfo.com', '+91-9878901234', 'C-Scheme, Jaipur, RJ - 302001', '08'),
('Vertex Cloud Services', '36AADCV9012R1Z7', 'billing@vertexcloud.in', '+91-9889012345', 'Gachibowli, Hyderabad, TS - 500032', '36')
ON CONFLICT DO NOTHING;

-- Vendors
INSERT INTO vendors (name, gstin, email, phone, billing_address, state_code) VALUES
('AWS India Pvt Ltd', '27AABCA1234R1Z1', 'billing@aws.amazon.in', '+91-8001234567', 'Floor 14, World Trade Centre, Bangalore, KA - 560001', '29'),
('Google Cloud India', '07AABCG5678R1Z2', 'cloud-billing@google.com', '+91-8002345678', 'Google India, Gurgaon, HR - 122002', '07'),
('Zoho Corporation', '33AABCA9012R1Z3', 'billing@zohocorp.com', '+91-8003456789', 'Estancia IT Park, Chennai, TN - 600119', '33'),
('Freshworks Inc', '33AABCF4567R1Z4', 'accounts@freshworks.com', '+91-8004567890', 'Global Infocity, Chennai, TN - 600119', '33'),
('Tata Communications', '27AABCT7890R1Z5', 'billing@tatacomm.in', '+91-8005678901', 'VSB, MG Road, Mumbai, MH - 400001', '27'),
('Infosys Ltd', '29AABCI1234R1Z6', 'accounts@infosys.com', '+91-8006789012', 'Electronics City, Bangalore, KA - 560100', '29')
ON CONFLICT DO NOTHING;
