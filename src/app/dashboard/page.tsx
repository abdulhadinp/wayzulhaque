'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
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
  const [userGroups, setUserGroups] = useState<UserGroup[]>([])
  const [userName, setUserName] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [viewingMaterial, setViewingMaterial] = useState<Material | null>(null)

  const fetchData = useCallback(async () => {
    const supabase = createClient()

    // Get user info
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .single()

    setUserName(profile?.full_name || 'Student')

    // Get user's groups
    const { data: groups } = await supabase
      .from('group_members')
      .select('group_id, groups(id, name)')
      .eq('user_id', user.id)

    setUserGroups((groups as any) || [])

    // Get materials accessible to the user (RLS handles filtering)
    const { data: mats } = await supabase
      .from('materials')
      .select(`
        *,
        material_access(group_id, groups(id, name))
      `)
      .order('created_at', { ascending: false })

    setMaterials(mats || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Get unique group names for filter tabs
  const groupNames = Array.from(
    new Set(userGroups.map((g) => g.groups?.name).filter(Boolean))
  ) as string[]

  // Filter materials by selected group
  const filteredMaterials = activeFilter === 'all'
    ? materials
    : materials.filter((m) =>
        m.material_access?.some((a) => a.groups?.name === activeFilter)
      )

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  if (loading) {
    return (
      <div className="dashboard-content">
        <div className="loading-screen">
          <div className="spinner spinner-lg"></div>
          <p className="loading-text">Loading your materials...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard-content">
      <div className="dashboard-welcome animate-fadeInUp">
        <h1>Welcome, {userName}! 👋</h1>
        <p>Access your Chemistry study materials below</p>
      </div>

      {/* Filter Tabs */}
      {groupNames.length > 0 && (
        <div className="filter-tabs animate-fadeInUp">
          <button
            className={`filter-tab ${activeFilter === 'all' ? 'active' : ''}`}
            onClick={() => setActiveFilter('all')}
          >
            All Materials
          </button>
          {groupNames.map((name) => (
            <button
              key={name}
              className={`filter-tab ${activeFilter === name ? 'active' : ''}`}
              onClick={() => setActiveFilter(name)}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {/* Materials Grid */}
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
                {material.description && (
                  <div className="material-card-desc">{material.description}</div>
                )}
                <div className="material-card-meta">
                  <span>{formatDate(material.created_at)}</span>
                  {material.material_access?.length > 0 && (
                    <div className="group-chips" style={{ gap: '4px' }}>
                      {material.material_access.map((a) => (
                        <span key={a.group_id} className="group-chip" style={{ fontSize: '10px', padding: '2px 6px' }}>
                          {a.groups?.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state animate-fadeIn">
          <div className="empty-state-icon">📚</div>
          <div className="empty-state-title">No Materials Available</div>
          <div className="empty-state-text">
            {activeFilter !== 'all'
              ? `No materials found for "${activeFilter}". Try selecting "All Materials".`
              : 'Your teacher hasn\'t uploaded any materials for your groups yet. Check back later!'}
          </div>
        </div>
      )}

      {/* Content Viewer Modal */}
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
