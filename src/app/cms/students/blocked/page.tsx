'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDateBS } from '@/lib/date-utils'
import { approveStudent } from '@/app/actions/students'

interface Student {
  id: string
  full_name: string
  email: string
  phone: string | null
  created_at: string
  updated_at: string
}

export default function BlockedStudentsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const fetchStudents = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'student')
      .eq('status', 'blocked')
      .order('updated_at', { ascending: false })

    setStudents(data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    const load = async () => {
      await fetchStudents()
    }
    load()
  }, [fetchStudents])

  async function handleUnblock(studentId: string) {
    setActionLoading(studentId)
    await approveStudent(studentId)
    setStudents((prev) => prev.filter((s) => s.id !== studentId))
    setActionLoading(null)
  }

  function formatDate(dateStr: string) {
    return formatDateBS(dateStr)
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner spinner-lg"></div>
        <p className="loading-text">Loading blocked students...</p>
      </div>
    )
  }

  return (
    <div className="animate-fadeInUp">
      <div className="cms-page-header">
        <div>
          <h2 className="cms-page-title">Blocked Students</h2>
          <p className="cms-page-subtitle">{students.length} blocked student(s)</p>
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
                <th>Blocked On</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td style={{ fontWeight: 600 }}>{student.full_name}</td>
                  <td>{student.email}</td>
                  <td>{student.phone || '—'}</td>
                  <td>{formatDate(student.updated_at)}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn btn-accent btn-sm"
                        onClick={() => handleUnblock(student.id)}
                        disabled={actionLoading === student.id}
                      >
                        {actionLoading === student.id ? '...' : '✓ Unblock & Approve'}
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
          <div className="empty-state-icon">🎉</div>
          <div className="empty-state-title">No Blocked Students</div>
          <div className="empty-state-text">
            No students are currently blocked. Blocked students will appear here.
          </div>
        </div>
      )}
    </div>
  )
}
