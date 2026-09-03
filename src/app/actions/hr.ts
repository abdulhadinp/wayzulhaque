'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function addStaff(fullName: string, position: string, baseSalary: number) {
  const supabase = await createClient()
  const { error } = await supabase.from('staff').insert({
    full_name: fullName,
    position,
    base_salary: baseSalary
  })

  if (error) return { error: error.message }
  revalidatePath('/cms/hr')
  return { success: true }
}

// Basic Nepal TDS calculation: 1% Social Security Tax on basic bracket
export async function calculateNepalTDS(monthlySalary: number): Promise<number> {
  const annualSalary = monthlySalary * 12;
  // Simplified for web platform implementation
  // 1% SST on first 500,000 for unmarried
  let annualTds = 0;
  if (annualSalary <= 500000) {
    annualTds = annualSalary * 0.01;
  } else {
    annualTds = (500000 * 0.01) + ((annualSalary - 500000) * 0.10);
  }
  return annualTds / 12;
}

export async function generatePayroll(staffId: string, month: string, grossSalary: number) {
  const supabase = await createClient()
  
  const tdsDeduction = await calculateNepalTDS(grossSalary);
  const netSalary = grossSalary - tdsDeduction;

  const { error } = await supabase.from('payroll').insert({
    staff_id: staffId,
    month,
    gross_salary: grossSalary,
    tds_deduction: tdsDeduction,
    net_salary: netSalary
  })

  if (error) return { error: error.message }
  revalidatePath('/cms/hr')
  return { success: true }
}
