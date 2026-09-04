'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from '@/app/actions/auth'
import { createClient } from '@/lib/supabase/client'

export default function CmsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [pendingCount, setPendingCount] = useState(0)

  const fetchPendingCount = useCallback(async () => {
    const supabase = createClient()
    const { count } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'student')
      .eq('status', 'pending')

    setPendingCount(count || 0)
  }, [])

  useEffect(() => {
    const load = async () => {
      await fetchPendingCount()
    }
    load()
  }, [fetchPendingCount])

  // Close sidebar on route change (mobile)
  useEffect(() => {
    setTimeout(() => setSidebarOpen(false), 0)
  }, [pathname])

  type NavItem = {
    href: string
    label: string
    icon: string
    exact?: boolean
    badge?: number
  }

  type NavSection = {
    section: string
    items: NavItem[]
  }

  const navItems: NavSection[] = [
    { section: 'Overview', items: [
      { href: '/cms', label: 'Dashboard', icon: '📊', exact: true },
      { href: '/cms/teach', label: 'Teach', icon: '🎓' },
    ]},
    { section: 'Students', items: [
      { href: '/cms/students/pending', label: 'Pending Requests', icon: '⏳', badge: pendingCount > 0 ? pendingCount : undefined },
      { href: '/cms/students/approved', label: 'Approved Students', icon: '✅' },
      { href: '/cms/students/blocked', label: 'Blocked Students', icon: '🚫' },
    ]},
    { section: 'Content', items: [
      { href: '/cms/materials', label: 'Materials', icon: '📁' },
      { href: '/cms/groups', label: 'Groups', icon: '👥' },
    ]},
    { section: 'Academics', items: [
      { href: '/cms/attendance', label: 'Attendance', icon: '📋' },
      { href: '/cms/marks', label: 'NEB Marks', icon: '📝' },
      { href: '/cms/notices', label: 'Notices', icon: '📢' },
    ]},
    { section: 'Administration', items: [
      { href: '/cms/billing', label: 'IRD Billing', icon: '💵' },
      { href: '/cms/certificates', label: 'Certificates', icon: '🎓' },
      { href: '/cms/hr', label: 'HR & Payroll', icon: '🧑‍🏫' },
    ]},
    { section: 'Settings', items: [
      { href: '/cms/portfolio', label: 'Portfolio Settings', icon: '🌐' },
    ]},
  ]

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href
    return pathname.startsWith(href)
  }

  return (
    <div className="cms-layout">
      {/* Overlay for mobile */}
      <div
        className={`cms-overlay ${sidebarOpen ? 'active' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`cms-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="cms-sidebar-header">
          <Link href="/" className="cms-sidebar-logo">
            <div className="navbar-logo-icon" style={{ width: 32, height: 32, fontSize: '14px' }}>⚗️</div>
            Chemistry World
          </Link>
          <span className="cms-sidebar-badge">CMS</span>
        </div>

        <nav className="cms-sidebar-nav">
          {navItems.map((section) => (
            <div key={section.section} className="cms-nav-section">
              <div className="cms-nav-label">{section.section}</div>
              {section.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`cms-nav-item ${isActive(item.href, item.exact) ? 'active' : ''}`}
                >
                  <span className="cms-nav-icon">{item.icon}</span>
                  {item.label}
                  {item.badge && (
                    <span className="cms-nav-badge">{item.badge}</span>
                  )}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="cms-sidebar-footer">
          <form action={signOut}>
            <button type="submit" className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start', gap: 'var(--space-3)' }}>
              <span>🚪</span> Sign Out
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <main className="cms-main">
        <header className="cms-header">
          <button
            className="cms-mobile-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            ☰
          </button>
          <h1 className="cms-header-title">
            {pathname === '/cms' && 'Dashboard'}
            {pathname.includes('/teach') && 'Teach'}
            {pathname.includes('/pending') && 'Pending Requests'}
            {pathname.includes('/approved') && 'Approved Students'}
            {pathname.includes('/blocked') && 'Blocked Students'}
            {pathname.includes('/materials') && 'Materials'}
            {pathname.includes('/groups') && 'Groups'}
            {pathname.includes('/portfolio') && 'Portfolio Settings'}
          </h1>
        </header>
        <div className="cms-content">
          {children}
        </div>
      </main>
    </div>
  )
}
