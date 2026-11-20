'use client'

import { useMemo, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { Surface } from '@/components/v2/ui/primitives'

export interface HandbookIndexEntry {
  bookId: string
  bookTitle: string
  sectionId: string
  title: string
  text: string
}

function snippet(text: string, q: string) {
  const i = text.toLowerCase().indexOf(q.toLowerCase())
  if (i < 0) return text.slice(0, 110)
  const start = Math.max(0, i - 40)
  return `${start > 0 ? '…' : ''}${text.slice(start, i + q.length + 70)}…`
}

/** Search box over every chapter (Figma: Staff handbook 107:1754). Hides the list while searching. */
export function HandbookSearch({ index, children }: { index: HandbookIndexEntry[]; children: ReactNode }) {
  const [q, setQ] = useState('')
  const query = q.trim()

  const results = useMemo(() => {
    if (query.length < 2) return []
    const words = query.toLowerCase().split(/\s+/)
    return index
      .map(e => {
        const hay = `${e.title} ${e.text}`.toLowerCase()
        const score = words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0) + (e.title.toLowerCase().includes(w) ? 2 : 0), 0)
        return { e, score }
      })
      .filter(r => r.score >= words.length)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
  }, [index, query])

  return (
    <div className="flex flex-col gap-5">
      <label className="flex items-center gap-2.5 rounded-[14px] border border-gl-hairline bg-gl-surface px-3.5 py-3">
        <Search className="size-[18px] shrink-0 text-gl-subtle" />
        <input
          type="search"
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Search the handbook"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-gl-fg placeholder:text-gl-subtle focus:outline-none"
        />
      </label>

      {query.length >= 2 ? (
        results.length === 0 ? (
          <Surface className="px-4 py-5 text-[15px] text-gl-muted">Nothing matches “{query}”.</Surface>
        ) : (
          <Surface>
            <ul className="divide-y divide-gl-hairline">
              {results.map(({ e }) => (
                <li key={`${e.bookId}/${e.sectionId}`}>
                  <Link
                    href={`/handbook?book=${e.bookId}&section=${e.sectionId}&highlight=${encodeURIComponent(query)}`}
                    className="flex flex-col gap-1 px-3.5 py-3 hover:bg-white/[0.03]"
                  >
                    <span className="text-[15px] font-semibold text-gl-fg">{e.title}</span>
                    <span className="text-xs text-gl-subtle">{e.bookTitle}</span>
                    <span className="line-clamp-2 text-[13px] text-gl-muted">{snippet(e.text, query.split(/\s+/)[0])}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Surface>
        )
      ) : (
        children
      )}
    </div>
  )
}
