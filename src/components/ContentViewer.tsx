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
  onClose: () => void
}

export default function ContentViewer({
  title,
  type,
  filePath,
  externalUrl,
  allowDownload,
  userName,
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
        // URL for viewing
        const { data, error } = await supabase.storage
          .from('materials')
          .createSignedUrl(filePath, 3600) // 1 hour expiry

        if (!error && data?.signedUrl) {
          setFileUrl(data.signedUrl)
        }

        // URL for downloading (only if allowed)
        if (allowDownload) {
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
  }, [filePath, type, externalUrl, onClose])

  // Prevent keyboard shortcuts while viewer is open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 's')) {
        e.preventDefault()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  if (type === 'link') return null

  return (
    <div className="viewer-overlay" onClick={(e) => {
      if (e.target === e.currentTarget) onClose()
    }}>
      <div className="viewer-header">
        <span className="viewer-title">{title}</span>
        <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
          {allowDownload && downloadUrl && (
            <a 
              href={downloadUrl} 
              className="btn btn-primary btn-sm"
              style={{ padding: '0.25rem 0.75rem', fontSize: 'var(--text-sm)' }}
            >
              ⬇️ Download
            </a>
          )}
          <button className="viewer-close" onClick={onClose} aria-label="Close viewer">
            ✕
          </button>
        </div>
      </div>
      <div className="viewer-body">
        {loading ? (
          <div className="loading-screen">
            <div className="spinner spinner-lg"></div>
            <p className="loading-text">Loading content...</p>
          </div>
        ) : fileUrl ? (
          <>
            {(type === 'pdf' || type === 'ppt' || type === 'other') && (
              <iframe
                src={`${fileUrl}#toolbar=0&navpanes=0&scrollbar=1`}
                title={title}
                style={{ width: '100%', height: '100%' }}
              />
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

        {/* Watermark overlay */}
        <div className="viewer-watermark">
          <div className="viewer-watermark-text">
            {userName} &bull; {userName} &bull; {userName} &bull; {userName} &bull; {userName}
          </div>
        </div>
      </div>
    </div>
  )
}
