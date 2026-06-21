import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Client = {
  id: string;
  name: string;
  gstin: string | null;
  email: string | null;
  phone: string | null;
  billing_address: string | null;
  state_code: string | null;
  created_at: string;
};

export type Vendor = {
  id: string;
  name: string;
  gstin: string | null;
  email: string | null;
  phone: string | null;
  billing_address: string | null;
  state_code: string | null;
  created_at: string;
};

export type IncomeCategory = {
  id: string;
  name: string;
  description: string | null;
};

export type ExpenseCategory = {
  id: string;
  name: string;
  description: string | null;
};

export type Transaction = {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category_id: string | null;
  description: string | null;
  transaction_date: string;
  client_id: string | null;
  vendor_id: string | null;
  payment_status: 'completed' | 'pending' | 'partial';
  payment_method: string | null;
  created_at: string;
  client?: Client | null;
  vendor?: Vendor | null;
  income_category?: IncomeCategory | null;
  expense_category?: ExpenseCategory | null;
};

export type InvoiceItem = {
  id: string;
  invoice_id: string;
  description: string;
  hsn_sac_code: string | null;
  quantity: number;
  unit_price: number;
  gst_rate: number;
  amount: number;
};

export type Invoice = {
  id: string;
  invoice_number: string;
  client_id: string | null;
  invoice_date: string;
  due_date: string | null;
  subtotal: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  is_recurring: boolean;
  recurring_frequency: string | null;
  next_invoice_date: string | null;
  notes: string | null;
  created_at: string;
  client?: Client | null;
  items?: InvoiceItem[];
};

export type CompanySettings = {
  id: string;
  company_name: string;
  gstin: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  logo_url: string | null;
  state_code: string | null;
};
