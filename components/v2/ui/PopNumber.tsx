'use client'

import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

/**
 * A number or count that pops in when it changes (Figma 141:74 motion note: "Numbers and
 * counts pop in (blur + spring) when they change"). The first render shows it as is; each later
 * change springs the new value up from a blur. With reduced motion it just swaps.
 */
export function PopNumber({ value, className }: { value: string | number; className?: string }) {
  const reduce = useReducedMotion()
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
  }, [])

  if (reduce) return <span className={className}>{value}</span>

  return (
    <span className={className} style={{ display: 'inline-grid' }}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={String(value)}
          style={{ gridArea: '1 / 1', display: 'inline-block' }}
          initial={mounted.current ? { opacity: 0, y: 10, scale: 0.7, filter: 'blur(4px)' } : false}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -8, filter: 'blur(4px)', transition: { duration: 0.15 } }}
          transition={{ type: 'spring', stiffness: 520, damping: 26 }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}
