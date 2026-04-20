'use client'

import { useEffect } from 'react'

export interface Shortcut {
  key: string
  meta?: boolean
  ctrl?: boolean
  alt?: boolean
  when?: () => boolean
  handler: (e: KeyboardEvent) => void
}

function isTyping(e: KeyboardEvent): boolean {
  const tag = (e.target as HTMLElement)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if ((e.target as HTMLElement)?.isContentEditable) return true
  return false
}

function matchesModifiers(shortcut: Shortcut, e: KeyboardEvent): boolean {
  return (
    !!shortcut.meta === e.metaKey &&
    !!shortcut.ctrl === e.ctrlKey &&
    !!shortcut.alt === e.altKey
  )
}

export function useKeyboardShortcuts(shortcuts: Shortcut[]) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return
      if (isTyping(e)) return

      for (const shortcut of shortcuts) {
        if (shortcut.key !== e.key) continue
        if (!matchesModifiers(shortcut, e)) continue
        if (shortcut.when && !shortcut.when()) continue
        e.preventDefault()
        shortcut.handler(e)
        return
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [shortcuts])
}

export const KEYBOARD_SHORTCUTS = [
  { key: '/', description: 'Focus search bar' },
  { key: 'n', description: 'Create new task' },
  { key: '?', description: 'Show keyboard shortcuts' },
  { key: 'Esc', description: 'Close dialog' },
  { key: '1', description: 'Switch to Backlog (mobile)' },
  { key: '2', description: 'Switch to In Progress (mobile)' },
  { key: '3', description: 'Switch to Review (mobile)' },
  { key: '4', description: 'Switch to Done (mobile)' },
] as const
