'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createExam(name: string, groupId: string, examDate: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('exams').insert({
    name,
    group_id: groupId,
    exam_date: examDate
  })

  if (error) return { error: error.message }
  revalidatePath('/cms/exams')
  return { success: true }
}

export async function deleteExam(examId: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('exams').delete().eq('id', examId)

  if (error) return { error: error.message }
  revalidatePath('/cms/exams')
  return { success: true }
}

export async function saveExamResults(records: { exam_id: string, student_id: string, marks_obtained: number, total_marks: number, remarks: string }[]) {
  const supabase = await createClient()
  const { error } = await supabase.from('exam_results').upsert(
    records,
    { onConflict: 'exam_id,student_id' }
  )

  if (error) return { error: error.message }
  revalidatePath('/cms/exams')
  revalidatePath('/dashboard')
  return { success: true }
}
