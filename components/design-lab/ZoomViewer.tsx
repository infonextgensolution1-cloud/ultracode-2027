'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

/*
  Zoom viewer for project photography.

  Thumbnails are wrapped in <Zoomable>; clicking, tapping or pressing Enter opens
  a full-screen viewer that supports:
    • zoom in / out buttons, mouse wheel, pinch (two fingers) and double-tap
    • drag to pan once zoomed in
    • keyboard: + − 0, arrow keys for next/previous, Esc to close
  Everything degrades to a plain photo grid without JavaScript.
*/

export type ZoomItem = {
  src: string
  alt: string
  title?: string
  meta?: string
}

const MIN_ZOOM = 1
const MAX_ZOOM = 4

type OpenFn = (items: ZoomItem[], index: number) => void

const ZoomCtx = createContext<OpenFn | null>(null)

export function ZoomProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ items: ZoomItem[]; index: number } | null>(null)
  const restoreFocus = useRef<HTMLElement | null>(null)

  const open = useCallback<OpenFn>((items, index) => {
    restoreFocus.current = document.activeElement as HTMLElement | null
    setState({ items, index })
  }, [])

  const close = useCallback(() => {
    setState(null)
    restoreFocus.current?.focus?.()
  }, [])

  return (
    <ZoomCtx.Provider value={open}>
      {children}
      {state ? (
        <Viewer
          items={state.items}
          index={state.index}
          onIndex={(i) => setState((s) => (s ? { ...s, index: i } : s))}
          onClose={close}
        />
      ) : null}
    </ZoomCtx.Provider>
  )
}

export function Zoomable({
  items,
  index,
  className,
  hint = 'Tap to zoom',
  sizes,
}: {
  items: ZoomItem[]
  index: number
  className?: string
  hint?: string
  sizes?: string
}) {
  const open = useContext(ZoomCtx)
  const item = items[index]
  if (!item) return null

  return (
    <button
      type="button"
      className={`lab-zoomable${className ? ` ${className}` : ''}`}
      onClick={() => open?.(items, index)}
      aria-label={`Open ${item.title || item.alt} at full size`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.src} alt={item.alt} loading="lazy" decoding="async" sizes={sizes} />
      <span className="lab-zoomable__hint" aria-hidden="true">
        <ZoomGlyph /> {hint}
      </span>
    </button>
  )
}

function ZoomGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="2" />
      <path d="M15.5 15.5 21 21M8 10.5h5M10.5 8v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function Viewer({
  items,
  index,
  onIndex,
  onClose,
}: {
  items: ZoomItem[]
  index: number
  onIndex: (i: number) => void
  onClose: () => void
}) {
  const item = items[index]
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [grabbing, setGrabbing] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinchStart = useRef<{ dist: number; zoom: number } | null>(null)
  const dragStart = useRef<{ x: number; y: number; pan: { x: number; y: number } } | null>(null)
  const lastTap = useRef(0)

  const reset = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [])

  // Clamp the pan so the photo cannot be dragged completely off the stage.
  const clampPan = useCallback((next: { x: number; y: number }, z: number) => {
    const stage = stageRef.current
    if (!stage) return next
    const limitX = (stage.clientWidth * (z - 1)) / 2
    const limitY = (stage.clientHeight * (z - 1)) / 2
    return {
      x: Math.max(-limitX, Math.min(limitX, next.x)),
      y: Math.max(-limitY, Math.min(limitY, next.y)),
    }
  }, [])

  const applyZoom = useCallback(
    (next: number) => {
      const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(next.toFixed(2))))
      setZoom(z)
      setPan((p) => (z === 1 ? { x: 0, y: 0 } : clampPan(p, z)))
    },
    [clampPan],
  )

  const step = useCallback((dir: 1 | -1) => applyZoom(zoom + dir * 0.5), [applyZoom, zoom])

  const go = useCallback(
    (dir: 1 | -1) => {
      const next = (index + dir + items.length) % items.length
      reset()
      onIndex(next)
    },
    [index, items.length, onIndex, reset],
  )

  // Lock page scroll while the viewer is open and move focus into it.
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === '+' || e.key === '=') step(1)
      else if (e.key === '-' || e.key === '_') step(-1)
      else if (e.key === '0') reset()
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, onClose, reset, step])

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    applyZoom(zoom + (e.deltaY < 0 ? 0.3 : -0.3))
  }

  const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y)

  const onPointerDown = (e: React.PointerEvent) => {
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values())
      pinchStart.current = { dist: dist(a, b), zoom }
      dragStart.current = null
      return
    }

    // Double-tap / double-click toggles between fit and 2.5×.
    const now = Date.now()
    if (now - lastTap.current < 300) {
      applyZoom(zoom > 1 ? 1 : 2.5)
      lastTap.current = 0
      return
    }
    lastTap.current = now

    if (zoom > 1) {
      dragStart.current = { x: e.clientX, y: e.clientY, pan }
      setGrabbing(true)
    }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (pointers.current.size === 2 && pinchStart.current) {
      const [a, b] = Array.from(pointers.current.values())
      const ratio = dist(a, b) / (pinchStart.current.dist || 1)
      applyZoom(pinchStart.current.zoom * ratio)
      return
    }

    const start = dragStart.current
    if (start) {
      setPan(clampPan({ x: start.pan.x + (e.clientX - start.x), y: start.pan.y + (e.clientY - start.y) }, zoom))
    }
  }

  const endPointer = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size < 2) pinchStart.current = null
    if (pointers.current.size === 0) {
      dragStart.current = null
      setGrabbing(false)
    }
  }

  const transform = useMemo(
    () => `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
    [pan.x, pan.y, zoom],
  )

  if (!item) return null

  return (
    <div className="lab-viewer" role="dialog" aria-modal="true" aria-label={item.title || item.alt}>
      <div className="lab-viewer__top">
        <p className="lab-viewer__caption">
          <strong>{item.title || item.alt}</strong>
          {item.meta ? <span>{item.meta}</span> : null}
        </p>
        <button ref={closeRef} type="button" className="lab-viewer__btn lab-viewer__btn--close" onClick={onClose}>
          Close ✕
        </button>
      </div>

      <div
        ref={stageRef}
        className="lab-viewer__stage"
        data-grabbing={grabbing}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="lab-viewer__img"
          src={item.src}
          alt={item.alt}
          style={{ transform, transition: grabbing ? 'none' : 'transform .2s cubic-bezier(.22,1,.36,1)' }}
          draggable={false}
        />
      </div>

      <div className="lab-viewer__bottom">
        {items.length > 1 ? (
          <button type="button" className="lab-viewer__btn" onClick={() => go(-1)} aria-label="Previous photo">
            ‹
          </button>
        ) : null}
        <button
          type="button"
          className="lab-viewer__btn"
          onClick={() => step(-1)}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Zoom out"
        >
          −
        </button>
        <span className="lab-viewer__zoom" aria-live="polite">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          className="lab-viewer__btn"
          onClick={() => step(1)}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Zoom in"
        >
          +
        </button>
        <button type="button" className="lab-viewer__btn" onClick={reset} disabled={zoom === 1 && pan.x === 0 && pan.y === 0}>
          Reset
        </button>
        {items.length > 1 ? (
          <button type="button" className="lab-viewer__btn" onClick={() => go(1)} aria-label="Next photo">
            ›
          </button>
        ) : null}
      </div>
    </div>
  )
}
