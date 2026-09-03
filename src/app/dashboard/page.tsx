'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDateBS } from '@/lib/date-utils'
import ContentViewer from '@/components/ContentViewer'

interface Material {
  id: string
  title: string
  description: string | null
  type: 'pdf' | 'ppt' | 'image' | 'link' | 'other'
  file_path: string | null
  file_name: string | null
  external_url: string | null
  allow_download: boolean
  created_at: string
  material_access: Array<{
    group_id: string
    groups: { id: string; name: string } | null
  }>
}

interface UserGroup {
  group_id: string
  groups: { id: string; name: string } | null
}

const TYPE_ICONS: Record<string, string> = {
  pdf: '📄',
  ppt: '📊',
  image: '🖼️',
  link: '🔗',
  other: '📎',
}

const TYPE_CLASSES: Record<string, string> = {
  pdf: 'material-type-pdf',
  ppt: 'material-type-ppt',
  image: 'material-type-image',
  link: 'material-type-link',
  other: 'material-type-other',
}

export default function DashboardPage() {
  const [materials, setMaterials] = useState<Material[]>([])
  const [notices, setNotices] = useState<any[]>([])
  const [attendance, setAttendance] = useState<any[]>([])
  const [examResults, setExamResults] = useState<any[]>([])
  
  const [userGroups, setUserGroups] = useState<UserGroup[]>([])
  const [userName, setUserName] = useState('')
  
  const [mainTab, setMainTab] = useState<'materials' | 'notices' | 'attendance' | 'exams'>('materials')
  const [activeFilter, setActiveFilter] = useState('all') // For materials
  
  const [loading, setLoading] = useState(true)
  const [viewingMaterial, setViewingMaterial] = useState<Material | null>(null)

  const fetchData = useCallback(async () => {
    const supabase = createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .single()

    setUserName(profile?.full_name || 'Student')

    const { data: groups } = await supabase
      .from('group_members')
      .select('group_id, groups(id, name)')
      .eq('user_id', user.id)

    const uGroups = (groups as unknown as UserGroup[]) || []
    setUserGroups(uGroups)

    const groupIds = uGroups.map(g => g.group_id)

    // Materials
    const { data: mats } = await supabase
      .from('materials')
      .select(`*, material_access(group_id, groups(id, name))`)
      .order('created_at', { ascending: false })

    // Notices
    let noticesQuery = supabase.from('notices').select('*, groups(name)').order('created_at', { ascending: false })
    if (groupIds.length > 0) {
      noticesQuery = noticesQuery.or(`group_id.in.(${groupIds.join(',')}),group_id.is.null`)
    } else {
      noticesQuery = noticesQuery.is('group_id', null)
    }
    const { data: nots } = await noticesQuery

    // Attendance
    const { data: att } = await supabase
      .from('attendance')
      .select('*, groups(name)')
      .eq('student_id', user.id)
      .order('date', { ascending: false })

    // Exams
    const { data: exms } = await supabase
      .from('exam_results')
      .select('*, exams(name, exam_date, groups(name))')
      .eq('student_id', user.id)
      .order('created_at', { ascending: false })

    setMaterials(mats || [])
    setNotices(nots || [])
    setAttendance(att || [])
    setExamResults(exms || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    const load = async () => {
      await fetchData()
    }
    load()
  }, [fetchData])

  const groupNames = Array.from(
    new Set(userGroups.map((g) => g.groups?.name).filter(Boolean))
  ) as string[]

  const filteredMaterials = activeFilter === 'all'
    ? materials
    : materials.filter((m) =>
        m.material_access?.some((a) => a.groups?.name === activeFilter)
      )

  if (loading) {
    return (
      <div className="dashboard-content">
        <div className="loading-screen">
          <div className="spinner spinner-lg"></div>
          <p className="loading-text">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard-content">
      <div className="dashboard-welcome animate-fadeInUp">
        <h1>Welcome, {userName}! 👋</h1>
        <p>Access your school portal below</p>
      </div>

      <div className="filter-tabs animate-fadeInUp" style={{ marginBottom: 'var(--space-6)' }}>
        <button className={`filter-tab ${mainTab === 'materials' ? 'active' : ''}`} onClick={() => setMainTab('materials')}>📚 Materials</button>
        <button className={`filter-tab ${mainTab === 'notices' ? 'active' : ''}`} onClick={() => setMainTab('notices')}>📢 Notices</button>
        <button className={`filter-tab ${mainTab === 'attendance' ? 'active' : ''}`} onClick={() => setMainTab('attendance')}>📋 Attendance</button>
        <button className={`filter-tab ${mainTab === 'exams' ? 'active' : ''}`} onClick={() => setMainTab('exams')}>📝 Exam Results</button>
      </div>

      {mainTab === 'materials' && (
        <div className="animate-fadeInUp">
          {groupNames.length > 0 && (
            <div className="filter-tabs" style={{ marginBottom: 'var(--space-6)', gap: 'var(--space-2)' }}>
              <button className={`filter-tab ${activeFilter === 'all' ? 'active' : ''}`} onClick={() => setActiveFilter('all')}>All Groups</button>
              {groupNames.map((name) => (
                <button key={name} className={`filter-tab ${activeFilter === name ? 'active' : ''}`} onClick={() => setActiveFilter(name)}>{name}</button>
              ))}
            </div>
          )}

          {filteredMaterials.length > 0 ? (
            <div className="materials-grid">
              {filteredMaterials.map((material) => (
                <div
                  key={material.id}
                  className="material-card animate-fadeInUp"
                  onClick={() => {
                    if (material.type === 'link' && material.external_url) {
                      window.open(material.external_url, '_blank', 'noopener,noreferrer')
                    } else {
                      setViewingMaterial(material)
                    }
                  }}
                >
                  <div className="material-card-header">
                    <div className={`material-type-icon ${TYPE_CLASSES[material.type] || TYPE_CLASSES.other}`}>
                      {TYPE_ICONS[material.type] || TYPE_ICONS.other}
                    </div>
                    <span className={`badge badge-${material.type}`}>
                      {material.type.toUpperCase()}
                    </span>
                  </div>
                  <div className="material-card-body">
                    <div className="material-card-title">{material.title}</div>
                    {material.description && <div className="material-card-desc">{material.description}</div>}
                    <div className="material-card-meta">
                      <span>{formatDateBS(material.created_at)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state animate-fadeIn">
              <div className="empty-state-icon">📚</div>
              <div className="empty-state-title">No Materials</div>
              <div className="empty-state-text">Check back later for updates.</div>
            </div>
          )}
        </div>
      )}

      {mainTab === 'notices' && (
        <div className="animate-fadeInUp" style={{ display: 'grid', gap: 'var(--space-4)' }}>
          {notices.length > 0 ? notices.map(n => (
            <div key={n.id} className="card card-elevated" style={{ padding: 'var(--space-4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-2)' }}>
                <h3 style={{ margin: 0 }}>{n.title}</h3>
                <span className="badge badge-link">{n.group_id ? n.groups?.name : 'Global Notice'}</span>
              </div>
              <p style={{ margin: 0, color: 'var(--neutral-600)', whiteSpace: 'pre-wrap' }}>{n.content}</p>
              <div style={{ fontSize: '12px', color: 'var(--neutral-400)', marginTop: 'var(--space-4)' }}>{formatDateBS(n.created_at)}</div>
            </div>
          )) : (
             <div className="empty-state"><div className="empty-state-text">No notices right now.</div></div>
          )}
        </div>
      )}

      {mainTab === 'attendance' && (
        <div className="card card-elevated animate-fadeInUp">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Date (B.S.)</th>
                  <th>Group</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {attendance.length > 0 ? attendance.map(a => (
                  <tr key={a.id}>
                    <td>{formatDateBS(a.date)}</td>
                    <td>{a.groups?.name}</td>
                    <td>
                      <span className={`badge badge-${a.status === 'present' ? 'pdf' : a.status === 'absent' ? 'other' : 'link'}`}>
                        {a.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                )) : <tr><td colSpan={3} style={{ textAlign: 'center' }}>No attendance records found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {mainTab === 'exams' && (
        <div className="card card-elevated animate-fadeInUp">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Exam</th>
                  <th>Date (B.S.)</th>
                  <th>Group</th>
                  <th>Marks</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {examResults.length > 0 ? examResults.map(r => (
                  <tr key={r.id}>
                    <td><strong>{r.exams?.name}</strong></td>
                    <td>{formatDateBS(r.exams?.exam_date)}</td>
                    <td>{r.exams?.groups?.name}</td>
                    <td><strong>{r.marks_obtained}</strong> / {r.total_marks}</td>
                    <td>{r.remarks || '-'}</td>
                  </tr>
                )) : <tr><td colSpan={5} style={{ textAlign: 'center' }}>No exam results found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewingMaterial && (
        <ContentViewer
          materialId={viewingMaterial.id}
          title={viewingMaterial.title}
          type={viewingMaterial.type}
          filePath={viewingMaterial.file_path || undefined}
          externalUrl={viewingMaterial.external_url || undefined}
          allowDownload={viewingMaterial.allow_download}
          userName={userName}
          onClose={() => setViewingMaterial(null)}
        />
      )}
    </div>
  )
}
