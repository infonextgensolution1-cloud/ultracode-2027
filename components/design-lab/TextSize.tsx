'use client'

import { useEffect, useState } from 'react'

/*
  Reader-friendly zoom for text. Steps the document's base font size, which the
  whole lab type scale is built on, so headings, body copy and buttons grow or
  shrink together. The choice is remembered on the device.
*/

const STEPS = [0.9, 1, 1.125, 1.25] as const
const KEY = 'ngms-lab-text-size'
const DEFAULT_INDEX = 1

export default function TextSize() {
  const [i, setI] = useState(DEFAULT_INDEX)

  useEffect(() => {
    const raw = window.localStorage.getItem(KEY)
    if (raw === null) return
    const saved = Number(raw)
    if (Number.isInteger(saved) && STEPS[saved] !== undefined) setI(saved)
  }, [])

  useEffect(() => {
    document.documentElement.style.fontSize = `${STEPS[i] * 100}%`
    window.localStorage.setItem(KEY, String(i))
    return () => {
      document.documentElement.style.fontSize = ''
    }
  }, [i])

  return (
    <div className="lab-text-size">
      <span className="lab-text-size__label" id="lab-text-size-label">
        Text
      </span>
      <button
        type="button"
        className="lab-text-size__btn"
        onClick={() => setI((v) => Math.max(0, v - 1))}
        disabled={i === 0}
        aria-describedby="lab-text-size-label"
        aria-label="Smaller text"
      >
        A−
      </button>
      <button
        type="button"
        className="lab-text-size__btn"
        onClick={() => setI((v) => Math.min(STEPS.length - 1, v + 1))}
        disabled={i === STEPS.length - 1}
        aria-describedby="lab-text-size-label"
        aria-label="Larger text"
      >
        A+
      </button>
    </div>
  )
}
