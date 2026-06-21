/*
# Fix transaction category schema

1. Problem
The transactions table has a single `category_id` column with no foreign key constraints.
Supabase implicit joins require foreign keys to work. Without them, the query
`.select("income_category:income_categories(*)")` silently returns null.

2. Solution
- Add `income_category_id` (FK to income_categories)
- Add `expense_category_id` (FK to expense_categories)
- Migrate existing data from category_id to the correct column based on type
- Drop the old category_id column
- Update all frontend queries to use the new columns
*/

-- Add new FK columns
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS income_category_id uuid REFERENCES income_categories(id) ON DELETE SET NULL;

ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS expense_category_id uuid REFERENCES expense_categories(id) ON DELETE SET NULL;

-- Migrate existing data: map category_id to the correct typed column
UPDATE transactions 
SET income_category_id = category_id 
WHERE type = 'income' AND category_id IS NOT NULL;

UPDATE transactions 
SET expense_category_id = category_id 
WHERE type = 'expense' AND category_id IS NOT NULL;

-- Drop old category_id column
ALTER TABLE transactions DROP COLUMN IF EXISTS category_id;
