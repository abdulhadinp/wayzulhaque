'use client'

import { useEffect } from 'react'

export default function ProtectedContent({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Disable right-click context menu
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault()
      return false
    }

    // Disable keyboard shortcuts for print, save, copy
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+P or Cmd+P (Print)
      if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault()
        return false
      }
      // Ctrl+S or Cmd+S (Save)
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        return false
      }
      // Ctrl+C or Cmd+C (Copy) on protected content
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        const selection = window.getSelection()
        if (selection && selection.toString().length > 0) {
          e.preventDefault()
          return false
        }
      }
      // PrintScreen
      if (e.key === 'PrintScreen') {
        e.preventDefault()
        return false
      }
      // F12 (DevTools)
      if (e.key === 'F12') {
        e.preventDefault()
        return false
      }
      // Ctrl+Shift+I or Cmd+Opt+I (DevTools)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'I') {
        e.preventDefault()
        return false
      }
    }

    // Disable drag
    const handleDragStart = (e: DragEvent) => {
      e.preventDefault()
      return false
    }

    // Console warning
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

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu)
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('dragstart', handleDragStart)
    }
  }, [])

  return (
    <div className="protected-content">
      {children}
    </div>
  )
}
