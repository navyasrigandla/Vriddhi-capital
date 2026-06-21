/*
# Vriddhi Capital - Financial Tracking & GST Invoicing Schema

1. New Tables
- `clients` - Master records for clients/customers
  - `id` (uuid, primary key)
  - `name` (text, not null)
  - `gstin` (text) - GST identification number
  - `email` (text)
  - `phone` (text)
  - `billing_address` (text)
  - `state_code` (text) - 2-digit state code for IGST/CGST+SGST determination
  - `created_at` (timestamptz)

- `vendors` - Master records for vendors/suppliers
  - Same structure as clients

- `income_categories` - Predefined income categories
  - `id` (uuid, primary key)
  - `name` (text, not null)
  - `description` (text)

- `expense_categories` - Predefined expense categories
  - `id` (uuid, primary key)
  - `name` (text, not null)
  - `description` (text)

- `transactions` - Income and expense entries
  - `id` (uuid, primary key)
  - `type` (text, not null) - 'income' or 'expense'
  - `amount` (numeric, not null)
  - `category_id` (uuid, references income/expense categories)
  - `description` (text)
  - `transaction_date` (date, not null)
  - `client_id` (uuid, references clients) - for income linked to client
  - `vendor_id` (uuid, references vendors) - for expense linked to vendor
  - `payment_status` (text, default 'completed') - 'completed', 'pending', 'partial'
  - `payment_method` (text)
  - `created_at` (timestamptz)

- `invoices` - GST-compliant invoices
  - `id` (uuid, primary key)
  - `invoice_number` (text, not null, unique)
  - `client_id` (uuid, references clients)
  - `invoice_date` (date, not null)
  - `due_date` (date)
  - `subtotal` (numeric, not null)
  - `cgst_amount` (numeric, default 0)
  - `sgst_amount` (numeric, default 0)
  - `igst_amount` (numeric, default 0)
  - `total_amount` (numeric, not null)
  - `status` (text, default 'draft') - 'draft', 'sent', 'paid', 'overdue', 'cancelled'
  - `is_recurring` (boolean, default false)
  - `recurring_frequency` (text) - 'monthly', 'quarterly', 'yearly'
  - `next_invoice_date` (date)
  - `notes` (text)
  - `created_at` (timestamptz)

- `invoice_items` - Line items for invoices
  - `id` (uuid, primary key)
  - `invoice_id` (uuid, references invoices)
  - `description` (text, not null)
  - `hsn_sac_code` (text)
  - `quantity` (numeric, default 1)
  - `unit_price` (numeric, not null)
  - `gst_rate` (numeric, default 0) - GST percentage
  - `amount` (numeric, not null)

- `company_settings` - Business profile for invoice generation
  - `id` (uuid, primary key)
  - `company_name` (text, not null)
  - `gstin` (text)
  - `address` (text)
  - `email` (text)
  - `phone` (text)
  - `logo_url` (text)
  - `state_code` (text)
  - `created_at` (timestamptz)

2. Security
- Enable RLS on all tables.
- Allow authenticated users full CRUD access (single-tenant app with auth).
*/

-- Clients table
CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  gstin text,
  email text,
  phone text,
  billing_address text,
  state_code text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_clients" ON clients;
CREATE POLICY "select_clients" ON clients FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_clients" ON clients;
CREATE POLICY "insert_clients" ON clients FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "update_clients" ON clients;
CREATE POLICY "update_clients" ON clients FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "delete_clients" ON clients;
CREATE POLICY "delete_clients" ON clients FOR DELETE TO authenticated USING (true);

-- Vendors table
CREATE TABLE IF NOT EXISTS vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  gstin text,
  email text,
  phone text,
  billing_address text,
  state_code text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_vendors" ON vendors;
CREATE POLICY "select_vendors" ON vendors FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_vendors" ON vendors;
CREATE POLICY "insert_vendors" ON vendors FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "update_vendors" ON vendors;
CREATE POLICY "update_vendors" ON vendors FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "delete_vendors" ON vendors;
CREATE POLICY "delete_vendors" ON vendors FOR DELETE TO authenticated USING (true);

-- Income categories
CREATE TABLE IF NOT EXISTS income_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE income_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_income_cats" ON income_categories;
CREATE POLICY "select_income_cats" ON income_categories FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_income_cats" ON income_categories;
CREATE POLICY "insert_income_cats" ON income_categories FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "update_income_cats" ON income_categories;
CREATE POLICY "update_income_cats" ON income_categories FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "delete_income_cats" ON income_categories;
CREATE POLICY "delete_income_cats" ON income_categories FOR DELETE TO authenticated USING (true);

-- Expense categories
CREATE TABLE IF NOT EXISTS expense_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE expense_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_expense_cats" ON expense_categories;
CREATE POLICY "select_expense_cats" ON expense_categories FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_expense_cats" ON expense_categories;
CREATE POLICY "insert_expense_cats" ON expense_categories FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "update_expense_cats" ON expense_categories;
CREATE POLICY "update_expense_cats" ON expense_categories FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "delete_expense_cats" ON expense_categories;
CREATE POLICY "delete_expense_cats" ON expense_categories FOR DELETE TO authenticated USING (true);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  amount numeric NOT NULL CHECK (amount >= 0),
  category_id uuid,
  description text,
  transaction_date date NOT NULL,
  client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
  vendor_id uuid REFERENCES vendors(id) ON DELETE SET NULL,
  payment_status text DEFAULT 'completed' CHECK (payment_status IN ('completed', 'pending', 'partial')),
  payment_method text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_transactions" ON transactions;
CREATE POLICY "select_transactions" ON transactions FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_transactions" ON transactions;
CREATE POLICY "insert_transactions" ON transactions FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "update_transactions" ON transactions;
CREATE POLICY "update_transactions" ON transactions FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "delete_transactions" ON transactions;
CREATE POLICY "delete_transactions" ON transactions FOR DELETE TO authenticated USING (true);

-- Invoices table
CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL UNIQUE,
  client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
  invoice_date date NOT NULL,
  due_date date,
  subtotal numeric NOT NULL DEFAULT 0,
  cgst_amount numeric DEFAULT 0,
  sgst_amount numeric DEFAULT 0,
  igst_amount numeric DEFAULT 0,
  total_amount numeric NOT NULL DEFAULT 0,
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'paid', 'overdue', 'cancelled')),
  is_recurring boolean DEFAULT false,
  recurring_frequency text CHECK (recurring_frequency IN ('monthly', 'quarterly', 'yearly')),
  next_invoice_date date,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_invoices" ON invoices;
CREATE POLICY "select_invoices" ON invoices FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_invoices" ON invoices;
CREATE POLICY "insert_invoices" ON invoices FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "update_invoices" ON invoices;
CREATE POLICY "update_invoices" ON invoices FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "delete_invoices" ON invoices;
CREATE POLICY "delete_invoices" ON invoices FOR DELETE TO authenticated USING (true);

-- Invoice items table
CREATE TABLE IF NOT EXISTS invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid REFERENCES invoices(id) ON DELETE CASCADE,
  description text NOT NULL,
  hsn_sac_code text,
  quantity numeric DEFAULT 1,
  unit_price numeric NOT NULL,
  gst_rate numeric DEFAULT 0,
  amount numeric NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_invoice_items" ON invoice_items;
CREATE POLICY "select_invoice_items" ON invoice_items FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_invoice_items" ON invoice_items;
CREATE POLICY "insert_invoice_items" ON invoice_items FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "update_invoice_items" ON invoice_items;
CREATE POLICY "update_invoice_items" ON invoice_items FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "delete_invoice_items" ON invoice_items;
CREATE POLICY "delete_invoice_items" ON invoice_items FOR DELETE TO authenticated USING (true);

-- Company settings
CREATE TABLE IF NOT EXISTS company_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL,
  gstin text,
  address text,
  email text,
  phone text,
  logo_url text,
  state_code text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_company_settings" ON company_settings;
CREATE POLICY "select_company_settings" ON company_settings FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_company_settings" ON company_settings;
CREATE POLICY "insert_company_settings" ON company_settings FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "update_company_settings" ON company_settings;
CREATE POLICY "update_company_settings" ON company_settings FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "delete_company_settings" ON company_settings;
CREATE POLICY "delete_company_settings" ON company_settings FOR DELETE TO authenticated USING (true);
