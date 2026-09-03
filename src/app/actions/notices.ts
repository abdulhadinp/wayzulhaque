'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createNotice(title: string, content: string, groupId: string | null) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const { error } = await supabase.from('notices').insert({
    title,
    content,
    group_id: groupId,
    created_by: user.id
  })

  if (error) return { error: error.message }
  revalidatePath('/cms/notices')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function deleteNotice(noticeId: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('notices').delete().eq('id', noticeId)

  if (error) return { error: error.message }
  revalidatePath('/cms/notices')
  revalidatePath('/dashboard')
  return { success: true }
}
