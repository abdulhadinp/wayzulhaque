-- ============================================================
-- MIGRATION PART 2: Invoice immutability triggers
-- Run this AFTER migration_new_tables.sql succeeds
-- ============================================================

CREATE OR REPLACE FUNCTION public.prevent_invoice_modification()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.amount IS DISTINCT FROM NEW.amount OR OLD.description IS DISTINCT FROM NEW.description THEN
    RAISE EXCEPTION 'IRD Compliance: Invoices cannot be modified after issuance. Use a credit note instead.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
