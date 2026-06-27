'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createGroup(formData: FormData) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const name = formData.get('name') as string
  const description = formData.get('description') as string

  if (!name) return { error: 'Group name is required.' }

  const { error } = await supabase
    .from('groups')
    .insert({
      name,
      description: description || null,
      created_by: user.id,
    })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/cms/groups')
  return { success: true }
}

export async function updateGroup(groupId: string, formData: FormData) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const name = formData.get('name') as string
  const description = formData.get('description') as string

  if (!name) return { error: 'Group name is required.' }

  const { error } = await supabase
    .from('groups')
    .update({
      name,
      description: description || null,
    })
    .eq('id', groupId)
    .eq('created_by', user.id) // Ensure they own it

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/cms/groups')
  return { success: true }
}

export async function deleteGroup(groupId: string) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('groups')
    .delete()
    .eq('id', groupId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/cms/groups')
  return { success: true }
}

export async function getGroups() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('groups')
    .select(`
      *,
      group_members(user_id, profiles(id, full_name, email))
    `)
    .order('created_at', { ascending: false })

  if (error) {
    return { error: error.message, data: [] }
  }

  return { data: data || [] }
}

export async function getGroupsSimple() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('groups')
    .select('id, name')
    .order('name')

  if (error) {
    return { data: [] }
  }

  return { data: data || [] }
}

export async function getGroupCount() {
  const supabase = await createClient()

  const { count, error } = await supabase
    .from('groups')
    .select('id', { count: 'exact', head: true })

  if (error) return 0
  return count || 0
}

export async function addMemberToGroup(groupId: string, userId: string) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('group_members')
    .upsert({ group_id: groupId, user_id: userId }, { onConflict: 'group_id,user_id' })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/cms/groups')
  return { success: true }
}

export async function removeMemberFromGroup(groupId: string, userId: string) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', userId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/cms/groups')
  return { success: true }
}
