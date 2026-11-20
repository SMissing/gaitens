import Link from 'next/link'
import { Plus } from 'lucide-react'
import { FilterChips } from '@/components/v2/ui/FilterChips'

export function EventFilters() {
  return (
    <FilterChips
      chips={[
        { label: 'Upcoming', href: '/upcoming-events' },
        { label: 'Past', href: '/past-events' },
      ]}
    />
  )
}

export function AddEventLink() {
  return (
    <Link
      href="/upcoming-events/new"
      className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg transition-colors hover:bg-white/15"
    >
      <Plus className="size-4" />
      Add event
    </Link>
  )
}
