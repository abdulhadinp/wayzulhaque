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

interface Group {
  id: string
  name: string
}

const TYPE_ICONS: Record<string, string> = {
  pdf: '\u{1F4C4}',
  ppt: '\u{1F4CA}',
  image: '\u{1F5BC}️',
  link: '\u{1F517}',
  other: '\u{1F4CE}',
}

const TYPE_CLASSES: Record<string, string> = {
  pdf: 'material-type-pdf',
  ppt: 'material-type-ppt',
  image: 'material-type-image',
  link: 'material-type-link',
  other: 'material-type-other',
}

export default function TeachPage() {
  const [materials, setMaterials] = useState<Material[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [activeGroup, setActiveGroup] = useState('all')
  const [loading, setLoading] = useState(true)
  const [viewingMaterial, setViewingMaterial] = useState<Material | null>(null)
  const [teacherName, setTeacherName] = useState('Teacher')

  const fetchData = useCallback(async () => {
    const supabase = createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .single()

    setTeacherName(profile?.full_name || 'Teacher')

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
    fetchData()
  }, [fetchData])

  const filteredMaterials = activeGroup === 'all'
    ? materials
    : materials.filter((m) =>
        m.material_access?.some((a) => a.group_id === activeGroup)
      )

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
          <h2 className="cms-page-title">Teach Mode</h2>
          <p className="cms-page-subtitle">Select a group and open materials for class</p>
        </div>
      </div>

      {/* Group filter tabs */}
      {groups.length > 0 && (
        <div className="filter-tabs" style={{ marginBottom: 'var(--space-6)', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          <button
            className={`filter-tab ${activeGroup === 'all' ? 'active' : ''}`}
            onClick={() => setActiveGroup('all')}
          >
            All Groups
          </button>
          {groups.map((group) => {
            const count = materials.filter((m) =>
              m.material_access?.some((a) => a.group_id === group.id)
            ).length
            return (
              <button
                key={group.id}
                className={`filter-tab ${activeGroup === group.id ? 'active' : ''}`}
                onClick={() => setActiveGroup(group.id)}
              >
                {group.name} ({count})
              </button>
            )
          })}
        </div>
      )}

      {/* Materials grid */}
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
                  <div className="group-chips" style={{ marginTop: 'var(--space-1)' }}>
                    {material.material_access?.map((a) => (
                      <span key={a.group_id} className="group-chip" style={{ fontSize: '10px' }}>
                        {a.groups?.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state animate-fadeIn">
          <div className="empty-state-icon">{activeGroup === 'all' ? '\u{1F4DA}' : '\u{1F4C2}'}</div>
          <div className="empty-state-title">
            {activeGroup === 'all' ? 'No Materials Yet' : 'No Materials in This Group'}
          </div>
          <div className="empty-state-text">
            {activeGroup === 'all'
              ? 'Upload materials from the Materials page to get started.'
              : 'Assign materials to this group from the Materials page.'}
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
          userName={teacherName}
          isTeacher={true}
          onClose={() => setViewingMaterial(null)}
        />
      )}
    </div>
  )
}
