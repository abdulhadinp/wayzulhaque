import { getStudentCounts } from '@/app/actions/students'
import { getMaterialCount } from '@/app/actions/materials'
import { getGroupCount } from '@/app/actions/groups'
import Link from 'next/link'

export default async function CmsDashboard() {
  const [studentCounts, materialCount, groupCount] = await Promise.all([
    getStudentCounts(),
    getMaterialCount(),
    getGroupCount(),
  ])

  return (
    <div className="animate-fadeInUp">
      <div className="cms-page-header">
        <div>
          <h2 className="cms-page-title">Dashboard Overview</h2>
          <p className="cms-page-subtitle">Manage your students, materials, and portfolio</p>
        </div>
      </div>

      <div className="cms-stats-grid">
        <Link href="/cms/students/pending" style={{ textDecoration: 'none' }}>
          <div className="stat-card">
            <div className="stat-icon stat-icon-warm">⏳</div>
            <div className="stat-info">
              <div className="stat-value">{studentCounts.pending}</div>
              <div className="stat-label">Pending Requests</div>
            </div>
          </div>
        </Link>

        <Link href="/cms/students/approved" style={{ textDecoration: 'none' }}>
          <div className="stat-card">
            <div className="stat-icon stat-icon-accent">✅</div>
            <div className="stat-info">
              <div className="stat-value">{studentCounts.approved}</div>
              <div className="stat-label">Approved Students</div>
            </div>
          </div>
        </Link>

        <Link href="/cms/students/blocked" style={{ textDecoration: 'none' }}>
          <div className="stat-card">
            <div className="stat-icon stat-icon-error">🚫</div>
            <div className="stat-info">
              <div className="stat-value">{studentCounts.blocked}</div>
              <div className="stat-label">Blocked Students</div>
            </div>
          </div>
        </Link>

        <Link href="/cms/materials" style={{ textDecoration: 'none' }}>
          <div className="stat-card">
            <div className="stat-icon stat-icon-primary">📁</div>
            <div className="stat-info">
              <div className="stat-value">{materialCount}</div>
              <div className="stat-label">Total Materials</div>
            </div>
          </div>
        </Link>

        <Link href="/cms/groups" style={{ textDecoration: 'none' }}>
          <div className="stat-card">
            <div className="stat-icon stat-icon-primary">👥</div>
            <div className="stat-info">
              <div className="stat-value">{groupCount}</div>
              <div className="stat-label">Groups</div>
            </div>
          </div>
        </Link>

        <div className="stat-card">
          <div className="stat-icon stat-icon-accent">👨‍🎓</div>
          <div className="stat-info">
            <div className="stat-value">{studentCounts.total}</div>
            <div className="stat-label">Total Students</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card card-elevated" style={{ marginTop: 'var(--space-4)' }}>
        <div className="card-header">
          <h3 className="card-title">Quick Actions</h3>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <Link href="/cms/students/pending" className="btn btn-outline btn-sm">
            Review Pending ({studentCounts.pending})
          </Link>
          <Link href="/cms/materials" className="btn btn-primary btn-sm">
            Upload Material
          </Link>
          <Link href="/cms/groups" className="btn btn-outline btn-sm">
            Manage Groups
          </Link>
          <Link href="/cms/portfolio" className="btn btn-outline btn-sm">
            Edit Portfolio
          </Link>
          <Link href="/" className="btn btn-ghost btn-sm" target="_blank">
            View Website ↗
          </Link>
        </div>
      </div>
    </div>
  )
}
