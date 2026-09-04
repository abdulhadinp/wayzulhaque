'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

interface ContentViewerProps {
  materialId: string
  title: string
  type: 'pdf' | 'ppt' | 'image' | 'link' | 'other'
  filePath?: string
  externalUrl?: string
  allowDownload?: boolean
  userName: string
  isTeacher?: boolean
  onClose: () => void
}

export default function ContentViewer({
  title,
  type,
  filePath,
  externalUrl,
  allowDownload,
  userName,
  isTeacher,
  onClose,
}: ContentViewerProps) {
  const [fileUrl, setFileUrl] = useState<string | null>(null)
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function getSignedUrl() {
      if (type === 'link' && externalUrl) {
        window.open(externalUrl, '_blank', 'noopener,noreferrer')
        onClose()
        return
      }

      if (filePath) {
        const supabase = createClient()
        const expiryTime = (allowDownload || isTeacher) ? 3600 : 60
        const { data, error } = await supabase.storage
          .from('materials')
          .createSignedUrl(filePath, expiryTime)

        if (!error && data?.signedUrl) {
          setFileUrl(data.signedUrl)
        }

        if (allowDownload || isTeacher) {
          const { data: dlData } = await supabase.storage
            .from('materials')
            .createSignedUrl(filePath, 3600, { download: true })

          if (dlData?.signedUrl) {
            setDownloadUrl(dlData.signedUrl)
          }
        }
      }
      setLoading(false)
    }

    getSignedUrl()
  }, [filePath, type, externalUrl, allowDownload, isTeacher, onClose])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
      if (!isTeacher) {
        if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 's')) {
          e.preventDefault()
        }
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 's' || e.key === 'S')) {
          e.preventDefault()
        }
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'i' || e.key === 'I')) {
          e.preventDefault()
        }
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'c' || e.key === 'C')) {
          e.preventDefault()
        }
        if ((e.ctrlKey || e.metaKey) && e.key === 'u') {
          e.preventDefault()
        }
        if (e.key === 'PrintScreen') {
          e.preventDefault()
          alert('Screenshots are disabled for this material. Your activity is being monitored.')
        }
      }
    }

    const handleContextMenu = (e: MouseEvent) => {
      if (!allowDownload && !isTeacher) {
        e.preventDefault()
      }
    }

    const handleBlur = () => {
      if (!allowDownload && !isTeacher) {
        document.body.classList.add('viewer-blurred')
      }
    }

    const handleFocus = () => {
      document.body.classList.remove('viewer-blurred')
    }

    const handleVisibilityChange = () => {
      if (!allowDownload && !isTeacher && document.visibilityState === 'hidden') {
        document.body.classList.add('viewer-blurred')
      } else if (document.visibilityState === 'visible') {
        document.body.classList.remove('viewer-blurred')
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('contextmenu', handleContextMenu)
    window.addEventListener('blur', handleBlur)
    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('contextmenu', handleContextMenu)
      window.removeEventListener('blur', handleBlur)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      document.body.classList.remove('viewer-blurred')
    }
  }, [onClose, allowDownload, isTeacher])

  if (type === 'link') return null

  const timestamp = new Date().toLocaleString()

  return (
    <div className="viewer-overlay" onClick={(e) => {
      if (e.target === e.currentTarget) onClose()
    }}>
      <div className="viewer-header">
        <span className="viewer-title">{title}</span>
        <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
          {(allowDownload || isTeacher) && downloadUrl && (
            <a
              href={downloadUrl}
              className="btn btn-primary btn-sm"
              style={{ padding: '0.25rem 0.75rem', fontSize: 'var(--text-sm)' }}
            >
              Download
            </a>
          )}
          <button className="viewer-close" onClick={onClose} aria-label="Close viewer">
            ✕
          </button>
        </div>
      </div>

      {/* Persistent identity strip — always visible, always in screenshots */}
      {!allowDownload && !isTeacher && (
        <div className="viewer-identity-strip">
          Viewing as: {userName} &nbsp;|&nbsp; {timestamp} &nbsp;|&nbsp; Protected Content — Screenshots are monitored
        </div>
      )}

      <div className="viewer-body viewer-blur-on-inactive">
        {loading ? (
          <div className="loading-screen">
            <div className="spinner spinner-lg"></div>
            <p className="loading-text">Loading content...</p>
          </div>
        ) : fileUrl ? (
          <>
            {(type === 'pdf' || type === 'ppt' || type === 'other') && (
              <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                <iframe
                  src={`https://docs.google.com/gview?url=${encodeURIComponent(fileUrl)}&embedded=true`}
                  title={title}
                  style={{ width: '100%', height: '100%' }}
                  sandbox={!allowDownload && !isTeacher ? "allow-scripts allow-same-origin" : undefined}
                />
                {!allowDownload && !isTeacher && (
                  <div className="protected-iframe-overlay" title="Downloading disabled" />
                )}
              </div>
            )}
            {type === 'image' && (
              <img
                src={fileUrl}
                alt={title}
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
              />
            )}
          </>
        ) : (
          <div className="loading-screen">
            <p className="loading-text">Unable to load content</p>
          </div>
        )}

        {/* Heavy forensic watermark for protected content */}
        {!allowDownload && !isTeacher && (
          <div className="viewer-watermark">
            <div className="watermark-layer watermark-layer-1">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="watermark-row">
                  {userName} &bull; {userName} &bull; {userName} &bull; {userName} &bull; {userName} &bull; {userName}
                </div>
              ))}
            </div>
            <div className="watermark-layer watermark-layer-2">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="watermark-row">
                  {userName} &bull; {userName} &bull; {userName} &bull; {userName} &bull; {userName}
                </div>
              ))}
            </div>
            <div className="watermark-layer watermark-layer-3">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="watermark-row">
                  {userName} &bull; {userName} &bull; {userName} &bull; {userName}
                </div>
              ))}
            </div>
            <div className="watermark-layer-center">
              <div>{userName}</div>
              <div className="watermark-center-sub">{timestamp}</div>
            </div>
          </div>
        )}

        {/* Simpler watermark for downloadable content */}
        {allowDownload && !isTeacher && (
          <div className="viewer-watermark">
            <div className="viewer-watermark-text">
              {userName} &bull; {userName} &bull; {userName}
            </div>
          </div>
        )}
      </div>

      {/* Bottom identity strip */}
      {!allowDownload && !isTeacher && (
        <div className="viewer-identity-strip viewer-identity-strip-bottom">
          {userName} &nbsp;|&nbsp; Download Disabled &nbsp;|&nbsp; All activity is logged
        </div>
      )}
    </div>
  )
}
