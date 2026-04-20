import { renderHook } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts'

interface PressOptions {
  meta?: boolean
  ctrl?: boolean
  alt?: boolean
  shift?: boolean
  target?: EventTarget
  isComposing?: boolean
}

function press(key: string, opts: PressOptions = {}) {
  const event = new KeyboardEvent('keydown', {
    key,
    metaKey: opts.meta ?? false,
    ctrlKey: opts.ctrl ?? false,
    altKey: opts.alt ?? false,
    shiftKey: opts.shift ?? false,
    bubbles: true,
    cancelable: true,
  })
  if (opts.isComposing) {
    Object.defineProperty(event, 'isComposing', { value: true })
  }
  const target = opts.target ?? window
  target.dispatchEvent(event)
  return event
}

describe('useKeyboardShortcuts', () => {
  it('fires each existing bare-key shortcut on bare press', () => {
    const handlers = {
      search: vi.fn(),
      create: vi.fn(),
      help: vi.fn(),
      col1: vi.fn(),
      col2: vi.fn(),
      col3: vi.fn(),
      col4: vi.fn(),
    }
    renderHook(() =>
      useKeyboardShortcuts([
        { key: '/', handler: handlers.search },
        { key: 'n', handler: handlers.create },
        { key: '?', handler: handlers.help },
        { key: '1', handler: handlers.col1 },
        { key: '2', handler: handlers.col2 },
        { key: '3', handler: handlers.col3 },
        { key: '4', handler: handlers.col4 },
      ])
    )

    press('/')
    press('n')
    press('?', { shift: true })
    press('1')
    press('2')
    press('3')
    press('4')

    expect(handlers.search).toHaveBeenCalledOnce()
    expect(handlers.create).toHaveBeenCalledOnce()
    expect(handlers.help).toHaveBeenCalledOnce()
    expect(handlers.col1).toHaveBeenCalledOnce()
    expect(handlers.col2).toHaveBeenCalledOnce()
    expect(handlers.col3).toHaveBeenCalledOnce()
    expect(handlers.col4).toHaveBeenCalledOnce()
  })

  it('does not fire bare-key bindings when a modifier is held', () => {
    const handler = vi.fn()
    renderHook(() => useKeyboardShortcuts([{ key: 'n', handler }]))

    press('n', { meta: true })
    press('n', { ctrl: true })
    press('n', { alt: true })
    press('n', { meta: true, alt: true })

    expect(handler).not.toHaveBeenCalled()

    press('n')
    expect(handler).toHaveBeenCalledOnce()
  })

  it('suppresses shortcuts while typing in an input', () => {
    const handler = vi.fn()
    renderHook(() => useKeyboardShortcuts([{ key: 'n', handler }]))

    const input = document.createElement('input')
    document.body.appendChild(input)
    try {
      press('n', { target: input })
    } finally {
      document.body.removeChild(input)
    }

    expect(handler).not.toHaveBeenCalled()
  })

  it('suppresses shortcuts while typing in a textarea or contentEditable', () => {
    const handler = vi.fn()
    renderHook(() => useKeyboardShortcuts([{ key: 'n', handler }]))

    const textarea = document.createElement('textarea')
    document.body.appendChild(textarea)
    const editable = document.createElement('div')
    editable.contentEditable = 'true'
    Object.defineProperty(editable, 'isContentEditable', { value: true })
    document.body.appendChild(editable)
    try {
      press('n', { target: textarea })
      press('n', { target: editable })
    } finally {
      document.body.removeChild(textarea)
      document.body.removeChild(editable)
    }

    expect(handler).not.toHaveBeenCalled()
  })

  it('skips handler during IME composition', () => {
    const handler = vi.fn()
    renderHook(() => useKeyboardShortcuts([{ key: 'n', handler }]))

    press('n', { isComposing: true })

    expect(handler).not.toHaveBeenCalled()
  })

  it('fires a modifier-bound shortcut only on the exact combo', () => {
    const handler = vi.fn()
    renderHook(() =>
      useKeyboardShortcuts([{ key: 'k', meta: true, handler }])
    )

    press('k')
    press('k', { ctrl: true })
    press('k', { meta: true, alt: true })
    expect(handler).not.toHaveBeenCalled()

    press('k', { meta: true })
    expect(handler).toHaveBeenCalledOnce()
  })

  it('honors the when() predicate', () => {
    const handler = vi.fn()
    let enabled = false
    renderHook(() =>
      useKeyboardShortcuts([
        { key: 'n', when: () => enabled, handler },
      ])
    )

    press('n')
    expect(handler).not.toHaveBeenCalled()

    enabled = true
    press('n')
    expect(handler).toHaveBeenCalledOnce()
  })

  it('calls preventDefault on matched bindings', () => {
    const handler = vi.fn()
    renderHook(() => useKeyboardShortcuts([{ key: 'n', handler }]))

    const event = press('n')

    expect(event.defaultPrevented).toBe(true)
  })
})
