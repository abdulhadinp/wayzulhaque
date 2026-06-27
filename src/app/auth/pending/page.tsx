import Link from 'next/link'
import { signOut } from '@/app/actions/auth'

export default function PendingPage() {
  return (
    <div className="status-page">
      <div className="status-card animate-fadeInUp">
        <div className="status-icon">⏳</div>
        <h1 className="status-title">Account Pending Approval</h1>
        <p className="status-text">
          Your account has been created successfully. Please wait for the teacher to approve your account before you can access the study materials.
          <br /><br />
          You will be able to log in once your account is approved.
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
