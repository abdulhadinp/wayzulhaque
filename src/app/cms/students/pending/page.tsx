'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { approveStudent, blockStudent } from '@/app/actions/students'

interface Student {
  id: string
  full_name: string
  email: string
  phone: string | null
  created_at: string
}

export default function PendingStudentsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const fetchStudents = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'student')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })

    setStudents(data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchStudents()
  }, [fetchStudents])

  async function handleApprove(studentId: string) {
    setActionLoading(studentId)
    await approveStudent(studentId)
    setStudents((prev) => prev.filter((s) => s.id !== studentId))
    setActionLoading(null)
  }

  async function handleBlock(studentId: string) {
    setActionLoading(studentId)
    await blockStudent(studentId)
    setStudents((prev) => prev.filter((s) => s.id !== studentId))
    setActionLoading(null)
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner spinner-lg"></div>
        <p className="loading-text">Loading pending requests...</p>
      </div>
    )
  }

  return (
    <div className="animate-fadeInUp">
      <div className="cms-page-header">
        <div>
          <h2 className="cms-page-title">Pending Requests</h2>
          <p className="cms-page-subtitle">{students.length} student(s) waiting for approval</p>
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
                <th>Requested</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td style={{ fontWeight: 600 }}>{student.full_name}</td>
                  <td>{student.email}</td>
                  <td>{student.phone || '—'}</td>
                  <td>{formatDate(student.created_at)}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn btn-accent btn-sm"
                        onClick={() => handleApprove(student.id)}
                        disabled={actionLoading === student.id}
                      >
                        {actionLoading === student.id ? '...' : '✓ Approve'}
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleBlock(student.id)}
                        disabled={actionLoading === student.id}
                      >
                        {actionLoading === student.id ? '...' : '✕ Deny'}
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
          <div className="empty-state-icon">✨</div>
          <div className="empty-state-title">No Pending Requests</div>
          <div className="empty-state-text">
            All signup requests have been reviewed. New requests will appear here.
          </div>
        </div>
      )}
    </div>
  )
}
