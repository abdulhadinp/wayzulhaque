import Link from 'next/link'
import { signOut } from '@/app/actions/auth'

export default function BlockedPage() {
  return (
    <div className="status-page">
      <div className="status-card animate-fadeInUp">
        <div className="status-icon">🚫</div>
        <h1 className="status-title">Account Blocked</h1>
        <p className="status-text">
          Your account has been blocked by the teacher. If you believe this is a mistake, please contact the teacher directly.
        </p>
        <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center', flexWrap: 'wrap' }}>
          <form action={signOut}>
            <button type="submit" className="btn btn-outline">Sign Out</button>
          </form>
          <Link href="/" className="btn btn-primary">Go Home</Link>
        </div>
      </div>
    </div>
  )
}
