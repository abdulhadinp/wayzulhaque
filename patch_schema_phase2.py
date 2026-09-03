import re

with open("supabase/schema.sql", "r") as f:
    content = f.read()

tables_sql = """
-- ============================================================
-- 3. PHASE 2: COMPLIANCE & HR TABLES
-- ============================================================

CREATE TABLE public.invoices (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_number text NOT NULL UNIQUE,
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  amount numeric NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'paid', 'cancelled')),
  issued_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.credit_notes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE RESTRICT NOT NULL,
  reason text NOT NULL,
  amount numeric NOT NULL,
  issued_date date NOT NULL DEFAULT CURRENT_DATE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.staff (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  position text NOT NULL,
  base_salary numeric NOT NULL,
  joined_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.payroll (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  staff_id uuid REFERENCES public.staff(id) ON DELETE CASCADE NOT NULL,
  month text NOT NULL,
  gross_salary numeric NOT NULL,
  tds_deduction numeric NOT NULL,
  net_salary numeric NOT NULL,
  paid_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);
"""

triggers_sql = """
-- Immutability triggers for invoices
CREATE OR REPLACE FUNCTION public.prevent_invoice_modification()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.amount IS DISTINCT FROM NEW.amount OR OLD.description IS DISTINCT FROM NEW.description THEN
    RAISE EXCEPTION 'IRD Compliance: Invoices cannot be modified after issuance. Use a credit note instead.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_invoice_immutability
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.prevent_invoice_modification();

CREATE OR REPLACE FUNCTION public.prevent_invoice_deletion()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'IRD Compliance: Invoices cannot be deleted. Issue a credit note to reverse the transaction.';
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_invoice_no_delete
  BEFORE DELETE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.prevent_invoice_deletion();

CREATE TRIGGER staff_updated_at
  BEFORE UPDATE ON public.staff
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
"""

policies_sql = """
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teacher can manage invoices"
  ON public.invoices FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());

CREATE POLICY "Students can view own invoices"
  ON public.invoices FOR SELECT TO authenticated
  USING (student_id = auth.uid());

CREATE POLICY "Teacher can manage credit notes"
  ON public.credit_notes FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());

CREATE POLICY "Teacher can manage staff"
  ON public.staff FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());

CREATE POLICY "Teacher can manage payroll"
  ON public.payroll FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());
"""

# Insert before 2. HELPER FUNCTIONS for tables
helper_idx = content.find("-- ============================================================\n-- 2. HELPER FUNCTIONS")
if helper_idx != -1:
    content = content[:helper_idx] + tables_sql + "\n" + content[helper_idx:]
else:
    content += "\n" + tables_sql

# Insert at the end of TRIGGERS (before 6. AUTO-CREATE PROFILE ON SIGNUP or at the end)
auto_create_idx = content.find("-- ============================================================\n-- 6. AUTO-CREATE PROFILE ON SIGNUP")
if auto_create_idx != -1:
    content = content[:auto_create_idx] + triggers_sql + "\n" + content[auto_create_idx:]
else:
    content += "\n" + triggers_sql

# Append policies at the end
content += "\n" + policies_sql

with open("supabase/schema.sql", "w") as f:
    f.write(content)
