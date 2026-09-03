'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDateBS } from '@/lib/date-utils'
import { uploadMaterial, updateMaterial, deleteMaterial, updateMaterialAccess } from '@/app/actions/materials'

interface MaterialAccess {
  group_id: string
  groups: { id: string; name: string } | null
}

interface Material {
  id: string
  title: string
  description: string | null
  type: string
  file_path: string | null
  file_name: string | null
  file_size: number | null
  external_url: string | null
  allow_download: boolean
  created_at: string
  material_access: MaterialAccess[]
}

interface Group {
  id: string
  name: string
}

const TYPE_ICONS: Record<string, string> = {
  pdf: '📄',
  ppt: '📊',
  image: '🖼️',
  link: '🔗',
  other: '📎',
}

export default function MaterialsPage() {
  const [materials, setMaterials] = useState<Material[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [showUploadForm, setShowUploadForm] = useState(false)
  const [uploadType, setUploadType] = useState<'file' | 'link'>('file')
  const [selectedGroups, setSelectedGroups] = useState<string[]>([])
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null)
  const [editAccessMaterial, setEditAccessMaterial] = useState<Material | null>(null)
  const [editGroups, setEditGroups] = useState<string[]>([])
  const [uploadError, setUploadError] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const fetchData = useCallback(async () => {
    const supabase = createClient()

    const [materialsRes, groupsRes] = await Promise.all([
      supabase
        .from('materials')
        .select('*, material_access(group_id, groups(id, name))')
        .order('created_at', { ascending: false }),
      supabase.from('groups').select('id, name').order('name'),
    ])

    setMaterials(materialsRes.data || [])
    setGroups(groupsRes.data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    const load = async () => {
      await fetchData()
    }
    load()
  }, [fetchData])

  async function handleUpload(formData: FormData) {
    setUploading(true)
    setUploadError(null)
    selectedGroups.forEach((gid) => formData.append('groupIds', gid))

    try {
      let result
      if (editingMaterial) {
        result = await updateMaterial(editingMaterial.id, formData)
      } else {
        result = await uploadMaterial(formData)
      }

      if (result?.error) {
        setUploadError(result.error)
      } else {
        setShowUploadForm(false)
        setEditingMaterial(null)
        setSelectedGroups([])
        setUploadError(null)
        formRef.current?.reset()
        await fetchData()
      }
    } catch {
      setUploadError('Upload failed. The file may be too large or there was a network error. Please try again.')
    }
    setUploading(false)
  }

  function handleEditClick(material: Material) {
    setEditingMaterial(material)
    setUploadType(material.type === 'link' ? 'link' : 'file')
    setSelectedGroups(material.material_access?.map(a => a.group_id) || [])
    setShowUploadForm(true)
  }

  function handleCancelClick() {
    setShowUploadForm(false)
    setEditingMaterial(null)
    setSelectedGroups([])
    formRef.current?.reset()
  }

  async function handleDelete(materialId: string) {
    if (!confirm('Are you sure you want to delete this material?')) return
    try {
      const result = await deleteMaterial(materialId)
      if (result?.error) {
        setUploadError(result.error)
      } else {
        setMaterials((prev) => prev.filter((m) => m.id !== materialId))
      }
    } catch {
      setUploadError('Failed to delete material. Please try again.')
    }
  }

  async function handleUpdateAccess() {
    if (!editAccessMaterial) return
    try {
      const result = await updateMaterialAccess(editAccessMaterial.id, editGroups)
      if (result?.error) {
        setUploadError(result.error)
      } else {
        setEditAccessMaterial(null)
        await fetchData()
      }
    } catch {
      setUploadError('Failed to update access. Please try again.')
    }
  }

  function formatFileSize(bytes: number | null) {
    if (!bytes) return '—'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  function formatDate(dateStr: string) {
    return formatDateBS(dateStr)
  }

  function detectFileType(fileName: string): string {
    const ext = fileName.split('.').pop()?.toLowerCase()
    if (ext === 'pdf') return 'pdf'
    if (['ppt', 'pptx'].includes(ext || '')) return 'ppt'
    if (['doc', 'docx', 'xls', 'xlsx'].includes(ext || '')) return 'other'
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext || '')) return 'image'
    return 'other'
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner spinner-lg"></div>
        <p className="loading-text">Loading materials...</p>
      </div>
    )
  }

  return (
    <div className="animate-fadeInUp">
      <div className="cms-page-header">
        <div>
          <h2 className="cms-page-title">Materials Management</h2>
          <p className="cms-page-subtitle">{materials.length} material(s) uploaded</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={showUploadForm ? handleCancelClick : () => setShowUploadForm(true)}
        >
          {showUploadForm ? '✕ Cancel' : '+ Upload Material'}
        </button>
      </div>

      {/* Upload Form */}
      {showUploadForm && (
        <div className="card card-elevated animate-fadeInUp" style={{ marginBottom: 'var(--space-8)' }}>
          <div className="card-header">
            <h3 className="card-title">{editingMaterial ? 'Edit Material' : 'Upload New Material'}</h3>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
            <button
              className={`btn ${uploadType === 'file' ? 'btn-primary' : 'btn-outline'} btn-sm`}
              onClick={() => setUploadType('file')}
            >
              📁 Upload File
            </button>
            <button
              className={`btn ${uploadType === 'link' ? 'btn-primary' : 'btn-outline'} btn-sm`}
              onClick={() => setUploadType('link')}
            >
              🔗 Add Link
            </button>
          </div>

          <form ref={formRef} action={handleUpload} className="auth-form" key={editingMaterial ? editingMaterial.id : 'new'}>
            <div className="form-group">
              <label htmlFor="title" className="form-label">Title *</label>
              <input id="title" name="title" type="text" className="form-input" placeholder="e.g., Chapter 1 - Atomic Structure" defaultValue={editingMaterial?.title || ''} required />
            </div>

            <div className="form-group">
              <label htmlFor="description" className="form-label">Description</label>
              <textarea id="description" name="description" className="form-input form-textarea" placeholder="Brief description of the material..." defaultValue={editingMaterial?.description || ''} />
            </div>

            {uploadType === 'file' ? (
              <div className="form-group">
                <label htmlFor="file" className="form-label">File *</label>
                <input
                  id="file"
                  name="file"
                  type="file"
                  className="form-input"
                  accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp"
                  required={!editingMaterial}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      if (file.size > 50 * 1024 * 1024) {
                        setUploadError('File is too large. Maximum size is 50MB.')
                        e.target.value = ''
                        return
                      }
                      setUploadError(null)
                      const type = detectFileType(file.name)
                      const typeInput = document.getElementById('type') as HTMLSelectElement
                      if (typeInput) typeInput.value = type
                    }
                  }}
                />
                <span className="form-hint">Accepted: PDF, PPT/PPTX, DOC/DOCX, XLS/XLSX, JPG, PNG, GIF, WEBP (max 50MB) {editingMaterial && "(Leave blank to keep existing file)"}</span>
              </div>
            ) : (
              <div className="form-group">
                <label htmlFor="externalUrl" className="form-label">URL *</label>
                <input
                  id="externalUrl"
                  name="externalUrl"
                  type="url"
                  className="form-input"
                  placeholder="https://example.com/resource"
                  defaultValue={editingMaterial?.external_url || ''}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="type" className="form-label">Type</label>
              <select id="type" name="type" className="form-input form-select" defaultValue={editingMaterial ? editingMaterial.type : (uploadType === 'link' ? 'link' : 'pdf')}>
                <option value="pdf">PDF</option>
                <option value="ppt">PowerPoint</option>
                <option value="image">Image</option>
                <option value="link">Link</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Download Settings */}
            <div className="form-group">
              <label className="checkbox-item" style={{ padding: 'var(--space-3)', border: '1px solid var(--neutral-200)', borderRadius: 'var(--radius-md)' }}>
                <input
                  type="checkbox"
                  name="allowDownload"
                  value="true"
                  defaultChecked={editingMaterial?.allow_download || false}
                />
                <span className="checkbox-item-label">
                  <strong>Allow Download</strong>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-500)', marginTop: '2px', fontWeight: 400 }}>
                    If checked, students can download this file. Otherwise, they can only view it securely.
                  </div>
                </span>
              </label>
            </div>

            {/* Group assignment */}
            <div className="form-group">
              <label className="form-label">Assign to Groups</label>
              <div className="checkbox-list" style={{ maxHeight: '200px', border: '1px solid var(--neutral-200)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-3)' }}>
                {groups.length > 0 ? groups.map((group) => (
                  <label key={group.id} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={selectedGroups.includes(group.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedGroups([...selectedGroups, group.id])
                        } else {
                          setSelectedGroups(selectedGroups.filter((id) => id !== group.id))
                        }
                      }}
                    />
                    <span className="checkbox-item-label">{group.name}</span>
                  </label>
                )) : (
                  <p style={{ color: 'var(--neutral-400)', fontSize: 'var(--text-sm)', padding: 'var(--space-2)' }}>
                    No groups yet. Create groups first to assign access.
                  </p>
                )}
              </div>
              <span className="form-hint">Select which groups can access this material</span>
            </div>

            {uploadError && (
              <div className="auth-message auth-message-error" style={{ marginBottom: 'var(--space-4)' }}>{uploadError}</div>
            )}

            <button type="submit" className="btn btn-primary" disabled={uploading}>
              {uploading ? (
                <>
                  <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }}></span>
                  Uploading...
                </>
              ) : (
                editingMaterial ? 'Update Material' : 'Upload Material'
              )}
            </button>
          </form>
        </div>
      )}

      {/* Materials List */}
      {materials.length > 0 ? (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Title</th>
                <th>Groups</th>
                <th>Size</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {materials.map((material) => (
                <tr key={material.id}>
                  <td>
                    <span style={{ fontSize: '20px' }}>{TYPE_ICONS[material.type] || TYPE_ICONS.other}</span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>
                      {material.title}
                      {material.allow_download && (
                        <span style={{ marginLeft: '8px', fontSize: '10px', backgroundColor: 'var(--primary-100)', color: 'var(--primary-700)', padding: '2px 6px', borderRadius: '4px' }}>
                          Downloadable
                        </span>
                      )}
                    </div>
                    {material.description && (
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-500)', marginTop: '2px' }}>
                        {material.description}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="group-chips">
                      {material.material_access?.map((a) => (
                        <span key={a.group_id} className="group-chip">
                          {a.groups?.name}
                        </span>
                      ))}
                      {(!material.material_access || material.material_access.length === 0) && (
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-400)' }}>No groups</span>
                      )}
                    </div>
                  </td>
                  <td>{formatFileSize(material.file_size)}</td>
                  <td>{formatDate(material.created_at)}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => handleEditClick(material)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setEditAccessMaterial(material)
                          setEditGroups(material.material_access?.map((a) => a.group_id) || [])
                        }}
                      >
                        Groups
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(material.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : !showUploadForm ? (
        <div className="empty-state">
          <div className="empty-state-icon">📁</div>
          <div className="empty-state-title">No Materials Yet</div>
          <div className="empty-state-text">
            Upload your first material — PDFs, PowerPoints, images, or links.
          </div>
          <button className="btn btn-primary" style={{ marginTop: 'var(--space-4)' }} onClick={() => setShowUploadForm(true)}>
            + Upload Material
          </button>
        </div>
      ) : null}

      {/* Edit Access Modal */}
      {editAccessMaterial && (
        <div className="modal-backdrop" onClick={() => setEditAccessMaterial(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Group Access</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setEditAccessMaterial(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-500)', marginBottom: 'var(--space-4)' }}>
                Select which groups can access &quot;{editAccessMaterial.title}&quot;
              </p>
              <div className="checkbox-list">
                {groups.map((group) => (
                  <label key={group.id} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={editGroups.includes(group.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setEditGroups([...editGroups, group.id])
                        } else {
                          setEditGroups(editGroups.filter((id) => id !== group.id))
                        }
                      }}
                    />
                    <span className="checkbox-item-label">{group.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost btn-sm" onClick={() => setEditAccessMaterial(null)}>Cancel</button>
              <button className="btn btn-primary btn-sm" onClick={handleUpdateAccess}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
