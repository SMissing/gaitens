'use client'

import { Printer } from 'lucide-react'
import { cn } from '@/lib/utils'

export function PrintButton({ label = 'Print', variant = 'primary' }: { label?: string; variant?: 'primary' | 'secondary' }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={cn(
        'flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold',
        variant === 'primary' ? 'bg-gl-fg text-gl-ink hover:bg-white/90' : 'bg-gl-raised text-gl-fg hover:bg-white/15'
      )}
    >
      <Printer className="size-4" />
      {label}
    </button>
  )
}
