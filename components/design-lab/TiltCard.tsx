'use client'

import { useRef, type CSSProperties, type ReactNode } from 'react'

/*
  Subtle depth on hover: the card leans towards the pointer by at most `max`
  degrees and lifts its shadow. Touch devices and visitors who prefer reduced
  motion get the flat card with its normal shadow (see lab.css).
*/

export default function TiltCard({
  children,
  className,
  max = 4,
  lift = 6,
  style,
}: {
  children: ReactNode
  className?: string
  /** Maximum rotation in degrees. Keep at or below 6 for a calm, premium feel. */
  max?: number
  /** How far the card rises, in pixels. */
  lift?: number
  style?: CSSProperties
}) {
  const ref = useRef<HTMLDivElement>(null)
  const frame = useRef(0)

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      el.style.transform = `perspective(900px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(
        2,
      )}deg) translateY(-${lift}px)`
      el.style.setProperty('--lab-light-x', `${((px + 0.5) * 100).toFixed(1)}%`)
      el.style.setProperty('--lab-light-y', `${((py + 0.5) * 100).toFixed(1)}%`)
    })
  }

  const onLeave = () => {
    const el = ref.current
    if (!el) return
    cancelAnimationFrame(frame.current)
    el.style.transform = ''
    el.style.removeProperty('--lab-light-x')
    el.style.removeProperty('--lab-light-y')
  }

  return (
    <div
      ref={ref}
      className={`lab-tilt${className ? ` ${className}` : ''}`}
      style={style}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <div className="lab-tilt__inner">{children}</div>
    </div>
  )
}
