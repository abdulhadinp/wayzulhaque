'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function markAttendance(records: { student_id: string, group_id: string, date: string, status: string }[]) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const { error } = await supabase.from('attendance').upsert(
    records,
    { onConflict: 'student_id,group_id,date' }
  )

  if (error) return { error: error.message }
  revalidatePath('/cms/attendance')
  revalidatePath('/dashboard')
  return { success: true }
}
