'use client'

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="empty-state animate-fadeIn">
      <div className="empty-state-icon">⚠️</div>
      <div className="empty-state-title">Something went wrong</div>
      <div className="empty-state-text">
        {error.message || 'An unexpected error occurred while loading the dashboard.'}
      </div>
      <button
        className="btn btn-primary"
        style={{ marginTop: 'var(--space-4)' }}
        onClick={reset}
      >
        Try Again
      </button>
    </div>
  )
}
