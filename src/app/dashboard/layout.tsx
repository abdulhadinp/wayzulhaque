import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { signOut } from '@/app/actions/auth'
import ProtectedContent from '@/components/ProtectedContent'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, email, role, status')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'student' || profile.status !== 'approved') {
    redirect('/auth/login')
  }

  return (
    <ProtectedContent>
      <div className="dashboard-layout">
        <header className="dashboard-header">
          <div className="dashboard-header-inner">
            <Link href="/dashboard" className="dashboard-logo">
              <div className="navbar-logo-icon" style={{ width: 32, height: 32, fontSize: '14px' }}>⚗️</div>
              Chemistry World
            </Link>
            <div className="dashboard-user-info">
              <span className="dashboard-user-name">👋 {profile.full_name}</span>
              <form action={signOut}>
                <button type="submit" className="btn btn-ghost btn-sm">Logout</button>
              </form>
            </div>
          </div>
        </header>
        {children}
      </div>
    </ProtectedContent>
  )
}
