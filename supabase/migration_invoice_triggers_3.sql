-- ============================================================
-- MIGRATION PART 4: Bind invoice triggers to the table
-- Run this AFTER parts 2 and 3 succeed
-- ============================================================

CREATE TRIGGER enforce_invoice_immutability
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.prevent_invoice_modification();

CREATE TRIGGER enforce_invoice_no_delete
  BEFORE DELETE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.prevent_invoice_deletion();
