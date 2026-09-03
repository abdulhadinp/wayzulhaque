'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDateBS } from '@/lib/date-utils'
import { blockStudent, assignStudentToGroup, removeStudentFromGroup } from '@/app/actions/students'

interface GroupMembership {
  group_id: string
  groups: { id: string; name: string } | null
}

interface Student {
  id: string
  full_name: string
  email: string
  phone: string | null
  created_at: string
  group_members?: GroupMembership[]
}

interface Group {
  id: string
  name: string
}

export default function ApprovedStudentsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [assignModal, setAssignModal] = useState<Student | null>(null)

  const fetchData = useCallback(async () => {
    const supabase = createClient()

    const [studentsRes, groupsRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('*, group_members(group_id, groups(id, name))')
        .eq('role', 'student')
        .eq('status', 'approved')
        .order('created_at', { ascending: false }),
      supabase.from('groups').select('id, name').order('name'),
    ])

    setStudents(studentsRes.data || [])
    setGroups(groupsRes.data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    const load = async () => {
      await fetchData()
    }
    load()
  }, [fetchData])

  async function handleBlock(studentId: string) {
    if (!confirm('Are you sure you want to block this student?')) return
    setActionLoading(studentId)
    await blockStudent(studentId)
    setStudents((prev) => prev.filter((s) => s.id !== studentId))
    setActionLoading(null)
  }

  async function handleAssignGroup(studentId: string, groupId: string) {
    setActionLoading(studentId)
    await assignStudentToGroup(studentId, groupId)
    await fetchData()
    setActionLoading(null)
  }

  async function handleRemoveGroup(studentId: string, groupId: string) {
    setActionLoading(studentId)
    await removeStudentFromGroup(studentId, groupId)
    await fetchData()
    setActionLoading(null)
  }

  function formatDate(dateStr: string) {
    return formatDateBS(dateStr)
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner spinner-lg"></div>
        <p className="loading-text">Loading approved students...</p>
      </div>
    )
  }

  return (
    <div className="animate-fadeInUp">
      <div className="cms-page-header">
        <div>
          <h2 className="cms-page-title">Approved Students</h2>
          <p className="cms-page-subtitle">{students.length} approved student(s)</p>
        </div>
      </div>

      {students.length > 0 ? (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Groups</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td style={{ fontWeight: 600 }}>{student.full_name}</td>
                  <td>{student.email}</td>
                  <td>{student.phone || '—'}</td>
                  <td>
                    <div className="group-chips">
                      {student.group_members?.map((gm) => (
                        <span key={gm.group_id} className="group-chip">
                          {gm.groups?.name}
                          <button
                            className="group-chip-remove"
                            onClick={() => handleRemoveGroup(student.id, gm.group_id)}
                            title="Remove from group"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                      {(!student.group_members || student.group_members.length === 0) && (
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-400)' }}>No groups</span>
                      )}
                    </div>
                  </td>
                  <td>{formatDate(student.created_at)}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => setAssignModal(student)}
                      >
                        + Group
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleBlock(student.id)}
                        disabled={actionLoading === student.id}
                      >
                        Block
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-state-icon">👨‍🎓</div>
          <div className="empty-state-title">No Approved Students</div>
          <div className="empty-state-text">
            Approve pending signup requests to see students here.
          </div>
        </div>
      )}

      {/* Assign to Group Modal */}
      {assignModal && (
        <div className="modal-backdrop" onClick={() => setAssignModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Assign {assignModal.full_name} to Group</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setAssignModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {groups.length > 0 ? (
                <div className="checkbox-list">
                  {groups.map((group) => {
                    const isMember = assignModal.group_members?.some((gm) => gm.group_id === group.id)
                    return (
                      <label key={group.id} className="checkbox-item">
                        <input
                          type="checkbox"
                          checked={isMember}
                          onChange={() => {
                            if (isMember) {
                              handleRemoveGroup(assignModal.id, group.id)
                            } else {
                              handleAssignGroup(assignModal.id, group.id)
                            }
                          }}
                        />
                        <span className="checkbox-item-label">{group.name}</span>
                      </label>
                    )
                  })}
                </div>
              ) : (
                <p style={{ color: 'var(--neutral-500)', textAlign: 'center' }}>
                  No groups created yet. Create groups first from the Groups page.
                </p>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary btn-sm" onClick={() => setAssignModal(null)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
