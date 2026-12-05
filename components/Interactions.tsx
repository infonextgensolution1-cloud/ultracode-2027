'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

// Desktop-only motion for the public site: 3D card tilt and a click-to-zoom photo viewer.
// Phones and tablets are left exactly as they were.
const DESKTOP = '(min-width: 1121px) and (hover: hover) and (pointer: fine)'
const TILT = '.ngx-svc__card, .ngx-pkg > li'
const MAX_TILT = 4 // degrees

export default function Interactions() {
  const pathname = usePathname()
  const dialog = useRef<HTMLDialogElement>(null)
  const [photo, setPhoto] = useState<{ src: string; alt: string } | null>(null)
  const [zoomed, setZoomed] = useState(false)
  const [desktop, setDesktop] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP)
    const on = () => setDesktop(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  useEffect(() => {
    if (!desktop || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let card: HTMLElement | null = null
    const reset = () => {
      if (card) card.style.transform = ''
      card = null
    }
    const move = (e: PointerEvent) => {
      const next = (e.target as Element).closest<HTMLElement>(TILT)
      if (next !== card) reset()
      if (!next) return
      card = next
      const r = next.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      next.style.transform = `perspective(900px) rotateX(${(-y * MAX_TILT).toFixed(2)}deg) rotateY(${(x * MAX_TILT).toFixed(2)}deg) translateY(-2px)`
    }
    document.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', reset)
    return () => {
      document.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', reset)
      reset()
    }
  }, [desktop])

  useEffect(() => {
    if (!desktop) return
    const tagged = new Set<HTMLImageElement>()
    // Photos that are not already links or buttons, and big enough to be worth enlarging.
    const eligible = (img: HTMLImageElement) => !img.closest('a, button, dialog') && img.clientWidth >= 220
    const tag = () => {
      document.querySelectorAll<HTMLImageElement>('main img').forEach((img) => {
        if (tagged.has(img) || !eligible(img)) return
        tagged.add(img)
        img.dataset.zoom = ''
        img.tabIndex = 0
        img.setAttribute('role', 'button')
      })
    }
    const open = (target: EventTarget | null) => {
      if (!(target instanceof HTMLImageElement) || !('zoom' in target.dataset)) return false
      setZoomed(false)
      setPhoto({ src: target.currentSrc || target.src, alt: target.alt })
      return true
    }
    const click = (e: MouseEvent) => void open(e.target)
    const key = (e: KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && open(e.target)) e.preventDefault()
    }
    tag()
    document.addEventListener('pointerover', tag)
    document.addEventListener('focusin', tag)
    document.addEventListener('click', click)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerover', tag)
      document.removeEventListener('focusin', tag)
      document.removeEventListener('click', click)
      document.removeEventListener('keydown', key)
      tagged.forEach((img) => {
        delete img.dataset.zoom
        img.removeAttribute('tabindex')
        img.removeAttribute('role')
      })
    }
  }, [desktop, pathname])

  useEffect(() => {
    if (photo) dialog.current?.showModal()
  }, [photo])

  if (!photo) return null

  return (
    <dialog ref={dialog} className="ngi-viewer" aria-label="Photo viewer" onClose={() => setPhoto(null)}>
      <button type="button" className="ngi-viewer__close" onClick={() => dialog.current?.close()}>
        Close ✕
      </button>
      <button
        type="button"
        className="ngi-viewer__stage"
        data-zoomed={zoomed}
        aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
        onClick={() => setZoomed((z) => !z)}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          e.currentTarget.style.setProperty('--x', `${((e.clientX - r.left) / r.width) * 100}%`)
          e.currentTarget.style.setProperty('--y', `${((e.clientY - r.top) / r.height) * 100}%`)
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.src} alt={photo.alt} />
      </button>
    </dialog>
  )
}
