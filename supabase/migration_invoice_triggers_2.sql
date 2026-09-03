-- ============================================================
-- MIGRATION PART 3: Invoice deletion prevention + trigger bindings
-- Run this AFTER migration_invoice_triggers.sql succeeds
-- ============================================================

CREATE OR REPLACE FUNCTION public.prevent_invoice_deletion()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'IRD Compliance: Invoices cannot be deleted. Issue a credit note to reverse the transaction.';
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;
