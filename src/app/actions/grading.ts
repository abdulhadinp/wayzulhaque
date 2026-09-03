'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

// NEB Grading Scale
export async function calculateNEBGrade(marksObtained: number, totalMarks: number) {
  const percentage = (marksObtained / totalMarks) * 100;
  
  if (percentage >= 90) return { grade: 'A+', gpa: 4.0 };
  if (percentage >= 80) return { grade: 'A', gpa: 3.6 };
  if (percentage >= 70) return { grade: 'B+', gpa: 3.2 };
  if (percentage >= 60) return { grade: 'B', gpa: 2.8 };
  if (percentage >= 50) return { grade: 'C+', gpa: 2.4 };
  if (percentage >= 40) return { grade: 'C', gpa: 2.0 };
  if (percentage >= 35) return { grade: 'D', gpa: 1.6 };
  return { grade: 'NG', gpa: 0.0 };
}

// Applies up to 3 grace marks to push a borderline NG to a D grade.
export async function calculateGraceMarks(theory: number, totalTheory: number): Promise<number> {
  const percentage = (theory / totalTheory) * 100;
  if (percentage < 35 && percentage >= 32) {
    const requiredToPass = Math.ceil((35 / 100) * totalTheory);
    const grace = requiredToPass - theory;
    if (grace > 0 && grace <= 3) {
      return grace;
    }
  }
  return 0;
}

export async function saveExamResultsWithGrace(
  records: { exam_id: string, student_id: string, theory_marks: number, practical_marks: number, total_marks: number, remarks: string }[]
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const processedRecords = await Promise.all(records.map(async r => ({
    ...r,
    grace_marks: await calculateGraceMarks(r.theory_marks, r.total_marks * 0.75)
  })))

  // Overwrite existing results using upsert
  const { error } = await supabase.from('exam_results').upsert(
    processedRecords,
    { onConflict: 'exam_id,student_id' }
  )

  if (error) return { error: error.message }
  revalidatePath('/cms/marks')
  revalidatePath('/dashboard')
  return { success: true }
}
