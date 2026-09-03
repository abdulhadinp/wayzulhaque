'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import NepaliDate from 'nepali-date-converter'

export async function createInvoice(studentId: string, amount: number, description: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  // Generate Invoice Number based on BS Fiscal Year
  const npDate = new NepaliDate()
  // Fiscal year in Nepal generally starts mid-July (Shrawan 1)
  // Simple approximation: if month >= 4 (Shrawan), FY is year/year+1, else year-1/year
  let fy = npDate.getYear()
  if (npDate.getMonth() < 3) fy -= 1; 
  const fyString = `${fy}-${(fy+1).toString().slice(2)}`

  // Get current count for this FY to generate sequential number
  const { count } = await supabase
    .from('invoices')
    .select('*', { count: 'exact', head: true })
    .like('invoice_number', `INV-${fyString}-%`)

  const seq = ((count || 0) + 1).toString().padStart(4, '0')
  const invoiceNumber = `INV-${fyString}-${seq}`

  const { error } = await supabase.from('invoices').insert({
    invoice_number: invoiceNumber,
    student_id: studentId,
    amount,
    description,
    status: 'issued'
  })

  if (error) return { error: error.message }
  revalidatePath('/cms/billing')
  return { success: true }
}

export async function createCreditNote(invoiceId: string, reason: string, amount: number) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  // 1. Insert credit note
  const { error: cnError } = await supabase.from('credit_notes').insert({
    invoice_id: invoiceId,
    reason,
    amount,
    created_by: user.id
  })

  if (cnError) return { error: cnError.message }

  // 2. Update invoice status to 'cancelled' (allowed by trigger, unlike amount/desc)
  const { error: invError } = await supabase
    .from('invoices')
    .update({ status: 'cancelled' })
    .eq('id', invoiceId)

  if (invError) return { error: invError.message }

  revalidatePath('/cms/billing')
  return { success: true }
}

export async function checkFeeDues(studentId: string) {
  const supabase = await createClient()
  // Fetch all issued (unpaid) invoices for the student
  const { data, error } = await supabase
    .from('invoices')
    .select('*')
    .eq('student_id', studentId)
    .eq('status', 'issued')

  if (error) return { error: error.message }
  return { hasDues: data.length > 0, unpaidInvoices: data }
}
