'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

function getContentType(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase()
  const mimeTypes: Record<string, string> = {
    pdf: 'application/pdf',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
  }
  return mimeTypes[ext || ''] || 'application/octet-stream'
}

export async function uploadMaterial(formData: FormData) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const title = formData.get('title') as string
  const description = formData.get('description') as string
  const type = formData.get('type') as string
  const file = formData.get('file') as File | null
  const externalUrl = formData.get('externalUrl') as string
  const allowDownload = formData.get('allowDownload') === 'true'
  const groupIds = formData.getAll('groupIds') as string[]

  if (!title) return { error: 'Title is required.' }

  let filePath: string | null = null
  let fileSize: number | null = null
  let fileName: string | null = null

  if (file && file.size > 0) {
    const ext = file.name.split('.').pop()
    const safeName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`
    filePath = `uploads/${safeName}`
    fileName = file.name
    fileSize = file.size

    const { error: uploadError } = await supabase.storage
      .from('materials')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: getContentType(file.name),
      })

    if (uploadError) {
      return { error: `Upload failed: ${uploadError.message}` }
    }
  }

  const { data: material, error: dbError } = await supabase
    .from('materials')
    .insert({
      title,
      description: description || null,
      type: type || 'other',
      file_path: filePath,
      file_size: fileSize,
      file_name: fileName,
      external_url: externalUrl || null,
      allow_download: allowDownload,
      uploaded_by: user.id,
    })
    .select('id')
    .single()

  if (dbError) {
    return { error: `Database error: ${dbError.message}` }
  }

  // Assign material to groups
  if (groupIds.length > 0 && material) {
    const accessRows = groupIds.map((gid) => ({
      material_id: material.id,
      group_id: gid,
    }))

    await supabase.from('material_access').insert(accessRows)
  }

  revalidatePath('/cms/materials')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function updateMaterial(materialId: string, formData: FormData) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const title = formData.get('title') as string
  const description = formData.get('description') as string
  const type = formData.get('type') as string
  const file = formData.get('file') as File | null
  const externalUrl = formData.get('externalUrl') as string
  const allowDownload = formData.get('allowDownload') === 'true'
  const groupIds = formData.getAll('groupIds') as string[]

  if (!title) return { error: 'Title is required.' }

  const updates: Record<string, unknown> = {
    title,
    description: description || null,
    type: type || 'other',
    external_url: externalUrl || null,
    allow_download: allowDownload,
  }

  // Handle new file upload if provided
  if (file && file.size > 0) {
    const ext = file.name.split('.').pop()
    const safeName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`
    const filePath = `uploads/${safeName}`

    const { error: uploadError } = await supabase.storage
      .from('materials')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: getContentType(file.name),
      })

    if (uploadError) return { error: `Upload failed: ${uploadError.message}` }
    
    // Optionally delete old file? Keeping it simple, just update path
    updates.file_path = filePath
    updates.file_name = file.name
    updates.file_size = file.size
  }

  const { error: dbError } = await supabase
    .from('materials')
    .update(updates)
    .eq('id', materialId)
    .eq('uploaded_by', user.id) // Security check

  if (dbError) return { error: `Database error: ${dbError.message}` }

  // Update group assignments (delete all existing for this material, then re-insert)
  await supabase.from('material_access').delete().eq('material_id', materialId)

  if (groupIds.length > 0) {
    const accessRows = groupIds.map((gid) => ({
      material_id: materialId,
      group_id: gid,
    }))
    await supabase.from('material_access').insert(accessRows)
  }

  revalidatePath('/cms/materials')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function deleteMaterial(materialId: string) {
  const supabase = await createClient()

  // Get the material first to find the file path
  const { data: material } = await supabase
    .from('materials')
    .select('file_path')
    .eq('id', materialId)
    .single()

  if (material?.file_path) {
    await supabase.storage.from('materials').remove([material.file_path])
  }

  const { error } = await supabase
    .from('materials')
    .delete()
    .eq('id', materialId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/cms/materials')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function getMaterials() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('materials')
    .select(`
      *,
      material_access(group_id, groups(id, name))
    `)
    .order('created_at', { ascending: false })

  if (error) {
    return { error: error.message, data: [] }
  }

  return { data: data || [] }
}

export async function getStudentMaterials() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('materials')
    .select(`
      *,
      material_access(group_id, groups(id, name))
    `)
    .order('created_at', { ascending: false })

  if (error) {
    return { error: error.message, data: [] }
  }

  return { data: data || [] }
}

export async function getMaterialCount() {
  const supabase = await createClient()

  const { count, error } = await supabase
    .from('materials')
    .select('id', { count: 'exact', head: true })

  if (error) return 0
  return count || 0
}

export async function updateMaterialAccess(materialId: string, groupIds: string[]) {
  const supabase = await createClient()

  // Remove existing access
  await supabase
    .from('material_access')
    .delete()
    .eq('material_id', materialId)

  // Add new access
  if (groupIds.length > 0) {
    const accessRows = groupIds.map((gid) => ({
      material_id: materialId,
      group_id: gid,
    }))

    const { error } = await supabase.from('material_access').insert(accessRows)
    if (error) return { error: error.message }
  }

  revalidatePath('/cms/materials')
  revalidatePath('/dashboard')
  return { success: true }
}
