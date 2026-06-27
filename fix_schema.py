import re

with open("supabase/schema.sql", "r") as f:
    content = f.read()

# Define boundaries
helper_funcs_start = content.find("-- ============================================================\n-- 1. HELPER FUNCTIONS")
tables_start = content.find("-- ============================================================\n-- 2. TABLES")
rls_start = content.find("-- ============================================================\n-- 3. ENABLE ROW LEVEL SECURITY")

# Extract parts
part_before = content[:helper_funcs_start]
helper_funcs_part = content[helper_funcs_start:tables_start]
tables_part = content[tables_start:rls_start]
part_after = content[rls_start:]

# Reorder: Tables first, then Helper Functions (update their numbering as well)
helper_funcs_part = helper_funcs_part.replace("-- 1. HELPER FUNCTIONS", "-- 2. HELPER FUNCTIONS")
tables_part = tables_part.replace("-- 2. TABLES", "-- 1. TABLES")

new_content = part_before + tables_part + helper_funcs_part + part_after

with open("supabase/schema.sql", "w") as f:
    f.write(new_content)
