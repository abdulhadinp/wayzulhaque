'use client'

import { useEffect } from 'react'

export default function ProtectedContent({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault()
      return false
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault()
        return false
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        return false
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        const selection = window.getSelection()
        if (selection && selection.toString().length > 0) {
          e.preventDefault()
          return false
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 's' || e.key === 'S')) {
        e.preventDefault()
        return false
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'c' || e.key === 'C')) {
        e.preventDefault()
        return false
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'u') {
        e.preventDefault()
        return false
      }
      if (e.key === 'PrintScreen') {
        e.preventDefault()
        return false
      }
      if (e.key === 'F12') {
        e.preventDefault()
        return false
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'i' || e.key === 'I')) {
        e.preventDefault()
        return false
      }
    }

    const handleDragStart = (e: DragEvent) => {
      e.preventDefault()
      return false
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        document.body.classList.add('viewer-blurred')
      } else {
        document.body.classList.remove('viewer-blurred')
      }
    }

    console.log(
      '%c⚠️ Content Protection Active',
      'color: red; font-size: 20px; font-weight: bold;'
    )
    console.log(
      '%cThis content is protected. Unauthorized copying or distribution is prohibited.',
      'color: #666; font-size: 14px;'
    )

    document.addEventListener('contextmenu', handleContextMenu)
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('dragstart', handleDragStart)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu)
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('dragstart', handleDragStart)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      document.body.classList.remove('viewer-blurred')
    }
  }, [])

  return (
    <div className="protected-content">
      {children}
    </div>
  )
}
