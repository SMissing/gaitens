'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * V2 bottom sheet (Figma: Quick actions sheet 55:1217): #1A1A1A, 28 top radius, grab handle,
 * 60% scrim. On desktop it becomes a centred panel.
 */
export function Sheet({
  open,
  onClose,
  title,
  labelledBy,
  header,
  className,
  children,
}: {
  open: boolean
  onClose: () => void
  /** Plain heading next to the close button. Omit and pass `header` for a custom top. */
  title?: ReactNode
  /** id of a custom heading inside `header` */
  labelledBy?: string
  header?: ReactNode
  className?: string
  children: ReactNode
}) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [open, onClose])

  const closeButton = (
    <button
      ref={closeRef}
      type="button"
      onClick={onClose}
      aria-label="Close"
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gl-raised text-gl-fg transition-colors hover:bg-white/15"
    >
      <X className="size-[18px]" />
    </button>
  )

  return (
    <AnimatePresence>
      {open && (
        <div data-sheet className="fixed inset-0 z-[60] flex items-end justify-center lg:items-center lg:p-6">
          <motion.div
            className="absolute inset-0 bg-black/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy ?? 'sheet-title'}
            className={cn(
              'relative flex max-h-[88dvh] w-full flex-col overflow-y-auto rounded-t-[28px] bg-gl-sheet px-4 pb-[max(34px,env(safe-area-inset-bottom))] pt-2.5 lg:max-h-[85dvh] lg:max-w-[440px] lg:rounded-[28px] lg:pb-6 lg:pt-5',
              className
            )}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 380 }}
          >
            <div className="flex justify-center pb-2.5 lg:hidden">
              <span className="h-[5px] w-10 rounded-[3px] bg-white/20" />
            </div>
            {header ? (
              <div className="flex items-start justify-between gap-3 px-1 pb-2.5">
                <div className="min-w-0 flex-1">{header}</div>
                {closeButton}
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 px-1 pb-2.5">
                <h2 id="sheet-title" className="text-2xl font-bold tracking-[-0.02em] text-gl-fg">
                  {title}
                </h2>
                {closeButton}
              </div>
            )}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
