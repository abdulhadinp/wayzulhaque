'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDateBS } from '@/lib/date-utils'
import { markAttendance } from '@/app/actions/attendance'

interface Group {
  id: string
  name: string
}

interface Student {
  id: string
  full_name: string
}

interface AttendanceRecord {
  student_id: string
  group_id: string
  date: string
  status: string
}

export default function AttendancePage() {
  const [groups, setGroups] = useState<Group[]>([])
  const [selectedGroup, setSelectedGroup] = useState<string>('')
  const [students, setStudents] = useState<Student[]>([])
  const [attendance, setAttendance] = useState<Record<string, string>>({})
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0])
  
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)

  const fetchGroups = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase.from('groups').select('id, name').order('name')
    setGroups(data || [])
    if (data && data.length > 0) setSelectedGroup(data[0].id)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchGroups()
  }, [fetchGroups])

  const fetchStudentsAndAttendance = useCallback(async () => {
    if (!selectedGroup || !date) return
    const supabase = createClient()
    
    // Fetch students in group
    const { data: members } = await supabase
      .from('group_members')
      .select('user_id, profiles!inner(id, full_name)')
      .eq('group_id', selectedGroup)
      
    const studentList = members?.map((m: any) => m.profiles) || []
    setStudents(studentList)

    // Fetch existing attendance
    const { data: records } = await supabase
      .from('attendance')
      .select('*')
      .eq('group_id', selectedGroup)
      .eq('date', date)

    const attMap: Record<string, string> = {}
    records?.forEach(r => attMap[r.student_id] = r.status)
    setAttendance(attMap)
  }, [selectedGroup, date])

  useEffect(() => {
    const load = async () => {
      await fetchStudentsAndAttendance()
    }
    load()
  }, [fetchStudentsAndAttendance])

  async function handleSave() {
    setActionLoading(true)
    const records = students.map(s => ({
      student_id: s.id,
      group_id: selectedGroup,
      date,
      status: attendance[s.id] || 'present' // default to present if unmarked
    }))
    
    const res = await markAttendance(records)
    if (res.error) alert(res.error)
    else alert('Attendance saved successfully')
    setActionLoading(false)
  }

  function handleStatusChange(studentId: string, status: string) {
    setAttendance(prev => ({ ...prev, [studentId]: status }))
  }

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>

  return (
    <div className="animate-fadeInUp">
      <div className="cms-page-header">
        <div>
          <h2 className="cms-page-title">Attendance</h2>
          <p className="cms-page-subtitle">Track daily student presence</p>
        </div>
      </div>

      <div className="card card-elevated" style={{ marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
          <div className="form-group" style={{ flex: 1, minWidth: '200px' }}>
            <label className="form-label">Select Group</label>
            <select className="form-input" value={selectedGroup} onChange={e => setSelectedGroup(e.target.value)}>
              {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ flex: 1, minWidth: '200px' }}>
            <label className="form-label">Date (AD)</label>
            <input type="date" className="form-input" value={date} onChange={e => setDate(e.target.value)} />
            <span style={{ fontSize: '12px', color: 'var(--neutral-500)', marginTop: '4px', display: 'block' }}>
              B.S. Date: {formatDateBS(date)}
            </span>
          </div>
        </div>
      </div>

      {students.length > 0 ? (
        <div className="card card-elevated">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Attendance Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map(s => (
                  <tr key={s.id}>
                    <td>{s.full_name}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                          <input type="radio" name={`att-${s.id}`} checked={(attendance[s.id] || 'present') === 'present'} onChange={() => handleStatusChange(s.id, 'present')} /> Present
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                          <input type="radio" name={`att-${s.id}`} checked={attendance[s.id] === 'absent'} onChange={() => handleStatusChange(s.id, 'absent')} /> Absent
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                          <input type="radio" name={`att-${s.id}`} checked={attendance[s.id] === 'late'} onChange={() => handleStatusChange(s.id, 'late')} /> Late
                        </label>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ padding: 'var(--space-4)', display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={actionLoading}>
              {actionLoading ? 'Saving...' : 'Save Attendance'}
            </button>
          </div>
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-state-title">No Students</div>
          <div className="empty-state-text">No students found in this group for the selected date.</div>
        </div>
      )}
    </div>
  )
}
