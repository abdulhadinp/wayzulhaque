'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatDateBS } from '@/lib/date-utils'
import { createNotice, deleteNotice } from '@/app/actions/notices'

interface Notice {
  id: string
  title: string
  content: string
  group_id: string | null
  created_at: string
  groups?: { name: string } | null
}

interface Group {
  id: string
  name: string
}

export default function NoticesPage() {
  const [notices, setNotices] = useState<Notice[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  
  // Form state
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [groupId, setGroupId] = useState('all')

  const fetchData = useCallback(async () => {
    const supabase = createClient()
    
    const [noticesRes, groupsRes] = await Promise.all([
      supabase.from('notices').select('*, groups(name)').order('created_at', { ascending: false }),
      supabase.from('groups').select('id, name').order('name')
    ])
    
    setNotices(noticesRes.data || [])
    setGroups(groupsRes.data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    const load = async () => {
      await fetchData()
    }
    load()
  }, [fetchData])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setActionLoading('create')
    const selectedGroupId = groupId === 'all' ? null : groupId
    const res = await createNotice(title, content, selectedGroupId)
    if (res.error) {
      alert(res.error)
    } else {
      setTitle('')
      setContent('')
      setGroupId('all')
      await fetchData()
    }
    setActionLoading(null)
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this notice?')) return
    setActionLoading(id)
    await deleteNotice(id)
    await fetchData()
    setActionLoading(null)
  }

  if (loading) {
    return <div className="loading-screen"><div className="spinner"></div></div>
  }

  return (
    <div className="animate-fadeInUp">
      <div className="cms-page-header">
        <div>
          <h2 className="cms-page-title">Notices</h2>
          <p className="cms-page-subtitle">Manage school announcements</p>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 'var(--space-8)' }}>
        <div className="card card-elevated">
          <div className="card-header">
            <h3 className="card-title">Create Notice</h3>
          </div>
          <form onSubmit={handleCreate} style={{ display: 'grid', gap: 'var(--space-4)' }}>
            <div className="form-group">
              <label className="form-label">Title</label>
              <input required type="text" className="form-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Dashain Holiday" />
            </div>
            <div className="form-group">
              <label className="form-label">Content</label>
              <textarea required className="form-input form-textarea" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Notice details..." />
            </div>
            <div className="form-group">
              <label className="form-label">Target Audience</label>
              <select className="form-input" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                <option value="all">All Students</option>
                {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" disabled={actionLoading === 'create'}>
              {actionLoading === 'create' ? 'Publishing...' : 'Publish Notice'}
            </button>
          </form>
        </div>

        <div className="card card-elevated">
          <div className="card-header">
            <h3 className="card-title">Recent Notices</h3>
          </div>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Target</th>
                  <th>Date (B.S.)</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {notices.map(n => (
                  <tr key={n.id}>
                    <td><strong>{n.title}</strong><div style={{ fontSize: '12px', color: '#666' }}>{n.content}</div></td>
                    <td>{n.group_id ? n.groups?.name : 'All Students'}</td>
                    <td>{formatDateBS(n.created_at)}</td>
                    <td>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(n.id)} disabled={actionLoading === n.id}>
                        {actionLoading === n.id ? '...' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
