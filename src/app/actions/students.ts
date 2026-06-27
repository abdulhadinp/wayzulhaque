'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function getStudentsByStatus(status: 'pending' | 'approved' | 'blocked') {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'student')
    .eq('status', status)
    .order('created_at', { ascending: false })

  if (error) {
    return { error: error.message, data: [] }
  }

  return { data: data || [] }
}

export async function getStudentCounts() {
  const supabase = await createClient()

  const [pending, approved, blocked] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student').eq('status', 'pending'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student').eq('status', 'approved'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student').eq('status', 'blocked'),
  ])

  return {
    pending: pending.count || 0,
    approved: approved.count || 0,
    blocked: blocked.count || 0,
    total: (pending.count || 0) + (approved.count || 0) + (blocked.count || 0),
  }
}

export async function approveStudent(studentId: string) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('profiles')
    .update({ status: 'approved' })
    .eq('id', studentId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/cms/students', 'layout')
  revalidatePath('/cms', 'layout')
  return { success: true }
}

export async function blockStudent(studentId: string) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('profiles')
    .update({ status: 'blocked' })
    .eq('id', studentId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/cms/students', 'layout')
  revalidatePath('/cms', 'layout')
  return { success: true }
}

export async function getStudentGroups(studentId: string) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('group_members')
    .select('group_id, groups(id, name)')
    .eq('user_id', studentId)

  if (error) {
    return { data: [] }
  }

  return { data: data || [] }
}

export async function assignStudentToGroup(studentId: string, groupId: string) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('group_members')
    .upsert({ user_id: studentId, group_id: groupId }, { onConflict: 'group_id,user_id' })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/cms/students', 'layout')
  revalidatePath('/cms/groups', 'layout')
  return { success: true }
}

export async function removeStudentFromGroup(studentId: string, groupId: string) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('group_members')
    .delete()
    .eq('user_id', studentId)
    .eq('group_id', groupId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/cms/students', 'layout')
  revalidatePath('/cms/groups', 'layout')
  return { success: true }
}
