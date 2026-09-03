'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { createGroup, updateGroup, deleteGroup, addMemberToGroup, removeMemberFromGroup } from '@/app/actions/groups'

interface GroupMember {
  user_id: string
  profiles: { id: string; full_name: string; email: string } | null
}

interface Group {
  id: string
  name: string
  description: string | null
  created_at: string
  group_members: GroupMember[]
}

interface Student {
  id: string
  full_name: string
  email: string
}

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([])
  const [approvedStudents, setApprovedStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [creating, setCreating] = useState(false)
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)
  const [managingGroup, setManagingGroup] = useState<Group | null>(null)

  const fetchData = useCallback(async () => {
    const supabase = createClient()

    const [groupsRes, studentsRes] = await Promise.all([
      supabase
        .from('groups')
        .select('*, group_members(user_id, profiles(id, full_name, email))')
        .order('created_at', { ascending: false }),
      supabase
        .from('profiles')
        .select('id, full_name, email')
        .eq('role', 'student')
        .eq('status', 'approved')
        .order('full_name'),
    ])

    setGroups(groupsRes.data || [])
    setApprovedStudents(studentsRes.data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    const load = async () => {
      await fetchData()
    }
    load()
  }, [fetchData])

  async function handleCreate(formData: FormData) {
    setCreating(true)
    let result
    if (editingGroup) {
      result = await updateGroup(editingGroup.id, formData)
    } else {
      result = await createGroup(formData)
    }
    
    if (result?.error) {
      alert(result.error)
    } else {
      setShowCreateForm(false)
      setEditingGroup(null)
      await fetchData()
    }
    setCreating(false)
  }

  function handleEditClick(group: Group) {
    setEditingGroup(group)
    setShowCreateForm(true)
  }

  function handleCancelClick() {
    setShowCreateForm(false)
    setEditingGroup(null)
  }

  async function handleDelete(groupId: string) {
    if (!confirm('Are you sure you want to delete this group? This will also remove all student assignments and material access for this group.')) return
    const result = await deleteGroup(groupId)
    if (result?.error) {
      alert(result.error)
    } else {
      setGroups((prev) => prev.filter((g) => g.id !== groupId))
    }
  }

  async function handleAddMember(groupId: string, userId: string) {
    await addMemberToGroup(groupId, userId)
    await fetchData()
    // Update the managing group reference
    if (managingGroup) {
      const updated = (await createClient().from('groups').select('*, group_members(user_id, profiles(id, full_name, email))').eq('id', groupId).single()).data
      if (updated) setManagingGroup(updated)
    }
  }

  async function handleRemoveMember(groupId: string, userId: string) {
    await removeMemberFromGroup(groupId, userId)
    await fetchData()
    if (managingGroup) {
      const updated = (await createClient().from('groups').select('*, group_members(user_id, profiles(id, full_name, email))').eq('id', groupId).single()).data
      if (updated) setManagingGroup(updated)
    }
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner spinner-lg"></div>
        <p className="loading-text">Loading groups...</p>
      </div>
    )
  }

  return (
    <div className="animate-fadeInUp">
      <div className="cms-page-header">
        <div>
          <h2 className="cms-page-title">Groups Management</h2>
          <p className="cms-page-subtitle">
            Organize students into groups for targeted content delivery
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={showCreateForm ? handleCancelClick : () => setShowCreateForm(true)}
        >
          {showCreateForm ? '✕ Cancel' : '+ Create Group'}
        </button>
      </div>

      {/* Create Group Form */}
      {showCreateForm && (
        <div className="card card-elevated animate-fadeInUp" style={{ marginBottom: 'var(--space-8)' }}>
          <div className="card-header">
            <h3 className="card-title">{editingGroup ? 'Edit Group' : 'Create New Group'}</h3>
          </div>
          <form action={handleCreate} className="auth-form" key={editingGroup ? editingGroup.id : 'new'}>
            <div className="form-group">
              <label htmlFor="name" className="form-label">Group Name *</label>
              <input
                id="name"
                name="name"
                type="text"
                className="form-input"
                placeholder='e.g., "Class 11 - Batch 2081" or "Class 12 - Organic Chemistry"'
                defaultValue={editingGroup?.name || ''}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="description" className="form-label">Description</label>
              <textarea
                id="description"
                name="description"
                className="form-input form-textarea"
                placeholder="Brief description of this group..."
                style={{ minHeight: '80px' }}
                defaultValue={editingGroup?.description || ''}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Saving...' : (editingGroup ? 'Update Group' : 'Create Group')}
            </button>
          </form>
        </div>
      )}

      {/* Groups List */}
      {groups.length > 0 ? (
        <div style={{ display: 'grid', gap: 'var(--space-6)' }}>
          {groups.map((group) => (
            <div key={group.id} className="card card-elevated">
              <div className="card-header">
                <div>
                  <h3 className="card-title">{group.name}</h3>
                  {group.description && (
                    <p style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-500)', marginTop: '2px' }}>
                      {group.description}
                    </p>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => handleEditClick(group)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => setManagingGroup(group)}
                  >
                    👥 Members ({group.group_members?.length || 0})
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(group.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
              {/* Show current members */}
              {group.group_members && group.group_members.length > 0 && (
                <div className="group-chips" style={{ marginTop: 'var(--space-2)' }}>
                  {group.group_members.map((m) => (
                    <span key={m.user_id} className="group-chip">
                      {m.profiles?.full_name || m.profiles?.email}
                      <button
                        className="group-chip-remove"
                        onClick={() => handleRemoveMember(group.id, m.user_id)}
                        title="Remove from group"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : !showCreateForm ? (
        <div className="empty-state">
          <div className="empty-state-icon">👥</div>
          <div className="empty-state-title">No Groups Yet</div>
          <div className="empty-state-text">
            Create groups like &quot;Class 11&quot; and &quot;Class 12&quot; to organize students and control material access.
          </div>
          <button className="btn btn-primary" style={{ marginTop: 'var(--space-4)' }} onClick={() => setShowCreateForm(true)}>
            + Create First Group
          </button>
        </div>
      ) : null}

      {/* Manage Members Modal */}
      {managingGroup && (
        <div className="modal-backdrop" onClick={() => setManagingGroup(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Members of {managingGroup.name}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setManagingGroup(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-500)', marginBottom: 'var(--space-4)' }}>
                Select approved students to add to this group
              </p>
              <div className="checkbox-list">
                {approvedStudents.length > 0 ? approvedStudents.map((student) => {
                  const isMember = managingGroup.group_members?.some((m) => m.user_id === student.id)
                  return (
                    <label key={student.id} className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={isMember}
                        onChange={() => {
                          if (isMember) {
                            handleRemoveMember(managingGroup.id, student.id)
                          } else {
                            handleAddMember(managingGroup.id, student.id)
                          }
                        }}
                      />
                      <div>
                        <div className="checkbox-item-label">{student.full_name}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-400)' }}>{student.email}</div>
                      </div>
                    </label>
                  )
                }) : (
                  <p style={{ color: 'var(--neutral-400)', fontSize: 'var(--text-sm)', padding: 'var(--space-4)', textAlign: 'center' }}>
                    No approved students yet. Approve pending requests first.
                  </p>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary btn-sm" onClick={() => setManagingGroup(null)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
