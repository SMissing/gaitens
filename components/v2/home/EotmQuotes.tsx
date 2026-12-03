'use client'

import { useEffect, useState } from 'react'

/** What voters said about the winners: one quote at a time, changing every 12s. */
export function EotmQuotes({ reasons }: { reasons: string[] }) {
  const [index, setIndex] = useState(0)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (reasons.length <= 1) return
    let swap: ReturnType<typeof setTimeout>
    const timer = setInterval(() => {
      setVisible(false)
      swap = setTimeout(() => {
        setIndex(i => (i + 1) % reasons.length)
        setVisible(true)
      }, 400)
    }, 12_000)
    return () => {
      clearInterval(timer)
      clearTimeout(swap)
    }
  }, [reasons.length])

  if (reasons.length === 0) return null

  return (
    <p
      className="line-clamp-2 min-h-[2.5em] text-center text-[13px] italic leading-[1.25em] text-gl-muted transition-opacity duration-300"
      style={{ opacity: visible ? 1 : 0 }}
      aria-live="polite"
    >
      &ldquo;{reasons[index]}&rdquo;
    </p>
  )
}
