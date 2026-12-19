import Link from 'next/link'
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, PlayCircle } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { HANDBOOK_BOOKS } from '@/lib/handbook/books'
import { keyWords, nodeText } from '@/lib/handbook/text'
import { getTrainingModules } from '@/lib/v2/training-data'
import { HighlightContent } from '@/components/layout/HighlightContent'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { IconTile, SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { HandbookSearch, type HandbookIndexEntry } from '@/components/v2/you/HandbookSearch'

const PINK = 'rgb(var(--rgb-garrison-pink))'

/** Figma: Staff handbook (107:1754) and a chapter (107:1972). Chapters link to their Learn unit. */
export default async function HandbookPage({
  searchParams,
}: {
  searchParams: { book?: string; section?: string; highlight?: string }
}) {
  const user = await requireAuth()
  const book = HANDBOOK_BOOKS.find(b => b.id === searchParams.book)
  const sectionIdx = book ? book.sections.findIndex(s => s.id === searchParams.section) : -1
  const section = book && sectionIdx >= 0 ? book.sections[sectionIdx] : null

  // ── Chapter ──────────────────────────────────────────────────────────────
  if (book && section) {
    const words = keyWords(section.title)
    const modules = await getTrainingModules(user)
    // "Practise it": the training unit whose title shares a key word with the chapter
    const practice = words.length ? modules.find(m => words.some(w => m.title.toLowerCase().includes(w))) : undefined
    const prev = book.sections[sectionIdx - 1]
    const next = book.sections[sectionIdx + 1]
    const highlight = (searchParams.highlight ?? '')
      .split(/\s+/)
      .filter(w => w.length >= 2)
      .map(w => w.toLowerCase())
    const minutes = Math.max(1, Math.round(nodeText(section.content).split(/\s+/).length / 220))

    return (
      <div className="relative min-h-dvh overflow-x-clip">
        <HeaderAtmosphere />
        <div className="relative mx-auto w-full max-w-[720px]">
          <SubPageHeader title={section.title} backHref={`/handbook?book=${book.id}`} backLabel={book.title} accent={PINK} compact={section.title.length > 14}>
            <p className="-mt-3 px-5 pb-4 text-[15px] text-gl-muted lg:px-8">{`${book.title}  ·  ${minutes} min read`}</p>
          </SubPageHeader>
          <div className="flex flex-col gap-5 px-5 pb-10 lg:px-8">
            <article className="text-[16px] leading-[25px] text-gl-muted [&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-gl-fg [&_h4]:font-semibold [&_h4]:text-gl-fg [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-3 [&_strong]:text-gl-fg [&_ul]:list-disc [&_ul]:pl-5">
              <HighlightContent searchWords={highlight}>{section.content}</HighlightContent>
            </article>

            {practice && (
              <Link
                href={`/training/module/${practice.id}`}
                className="flex items-center gap-3 rounded-2xl border border-gl-learn/40 bg-gl-learn/[0.08] p-3.5 transition-colors hover:bg-gl-learn/[0.14]"
              >
                <PlayCircle className="size-8 shrink-0 text-gl-learn" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[15px] font-semibold text-gl-fg">Practise it</span>
                  <span className="truncate text-xs text-gl-muted">
                    {[practice.category, practice.title, practice.completed ? 'done' : null].filter(Boolean).join('  ·  ')}
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-gl-learn" />
              </Link>
            )}

            <nav className="flex gap-2.5">
              {prev ? (
                <Link href={`/handbook?book=${book.id}&section=${prev.id}`} className="flex flex-1 items-center gap-2 rounded-[14px] bg-gl-raised px-3.5 py-3 text-sm font-semibold text-gl-fg">
                  <ArrowLeft className="size-4 shrink-0" />
                  <span className="truncate">{prev.title}</span>
                </Link>
              ) : (
                <span className="flex-1" />
              )}
              {next && (
                <Link href={`/handbook?book=${book.id}&section=${next.id}`} className="flex flex-1 items-center justify-end gap-2 rounded-[14px] bg-gl-raised px-3.5 py-3 text-right text-sm font-semibold text-gl-fg">
                  <span className="truncate">{next.title}</span>
                  <ArrowRight className="size-4 shrink-0" />
                </Link>
              )}
            </nav>
          </div>
        </div>
      </div>
    )
  }

  // ── Landing (all books, or one book's chapters) ──────────────────────────
  const books = book ? [book] : HANDBOOK_BOOKS
  const index: HandbookIndexEntry[] = HANDBOOK_BOOKS.flatMap(b =>
    b.sections.map(s => ({
      bookId: b.id,
      bookTitle: b.title,
      sectionId: s.id,
      title: s.title,
      text: nodeText(s.content).replace(/\s+/g, ' ').trim(),
    }))
  )

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title={book ? book.title : 'Staff handbook'}
          backHref={book ? '/handbook' : '/you'}
          backLabel={book ? 'All books' : 'Back to You'}
          accent={PINK}
          compact
        />
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <HandbookSearch index={index}>
            <div className="flex flex-col gap-6">
              {books.map(b => (
                <section key={b.id}>
                  <SectionLabel className="text-gl-you">{b.title}</SectionLabel>
                  <Surface>
                    <ul className="divide-y divide-gl-hairline">
                      {b.sections.map(s => (
                        <li key={s.id}>
                          <Link href={`/handbook?book=${b.id}&section=${s.id}`} className="flex items-center gap-3 px-3.5 py-3 hover:bg-white/[0.03]">
                            <IconTile className="bg-gl-you/[0.14] text-gl-you">
                              <BookOpen />
                            </IconTile>
                            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-gl-fg">{s.title}</span>
                            <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Surface>
                </section>
              ))}
            </div>
          </HandbookSearch>
        </div>
      </div>
    </div>
  )
}
