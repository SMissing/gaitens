import Link from 'next/link'
import { ChevronRight, Pin } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { Avatar, IconTile, SectionLabel, Surface } from '@/components/v2/ui/primitives'

// Figma: Business info (71:900). Addresses and hours as written in the design.
const VENUES = [
  { name: 'The Garrison', address: 'Moulsham St, Chelmsford', hours: 'Open till 3am', tone: 'bg-garrison-cyan/[0.14] text-garrison-cyan' },
  { name: 'Spirits Bar & Games', address: 'Springfield Rd, Chelmsford', hours: 'Open till 12am', tone: 'bg-gl-learn/[0.14] text-gl-learn' },
  { name: 'Bassment', address: 'Wells St, Chelmsford', hours: 'Fri and Sat till 5am', tone: 'bg-gl-calendar/[0.14] text-gl-calendar' },
]

const GROUPS = [
  {
    title: 'Head office',
    className: 'text-gl-you',
    roles: [
      { title: 'Owners', people: ['Samuel Gaitens', 'Chelsea Gaitens'] },
      { title: 'Operations Manager', people: ['Kyle Price'] },
      { title: 'Branding Manager', people: ['Nick Henton'] },
    ],
  },
  {
    title: 'Site management',
    className: 'text-gl-learn',
    roles: [
      { title: 'Garrison General Manager', people: ['James Harvey'] },
      { title: 'Spirits General Manager', people: ['Sam Missing'] },
      { title: 'Bassment General Manager', people: ['Matt Douglas'] },
    ],
  },
  {
    title: 'Infrastructure',
    className: 'text-gl-manage',
    roles: [
      { title: 'Maintenance', people: ['Dan Gaitens'] },
    ],
  },
]

/** Figma: Business info (71:900). Venues, the company, then who does what. */
export default async function BusinessesPage() {
  await requireAuth()

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="Business info" backHref="/you" backLabel="Back to You" accent="rgb(var(--rgb-garrison-pink))">
          <p className="-mt-3 px-5 pb-4 text-[15px] text-gl-muted lg:px-8">Addresses, hours and who does what, for every venue.</p>
        </SubPageHeader>
        <div className="stagger-in flex flex-col gap-6 px-4 pb-10 lg:px-8">
          <section>
            <SectionLabel className="text-gl-you">Venues</SectionLabel>
            <Surface>
              <ul className="divide-y divide-gl-hairline">
                {VENUES.map(v => (
                  <li key={v.name}>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${v.name}, ${v.address}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 px-4 py-[13px] transition-colors hover:bg-white/[0.03]"
                    >
                      <IconTile className={`size-10 rounded-xl ${v.tone}`}>
                        <Pin />
                      </IconTile>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-gl-fg">{v.name}</span>
                        <span className="truncate text-xs text-gl-muted">{`${v.address}  ·  ${v.hours}`}</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-gl-subtle" aria-label="Open in maps" />
                    </a>
                  </li>
                ))}
              </ul>
            </Surface>
          </section>

          <section>
            <SectionLabel className="text-gl-manage">Company</SectionLabel>
            <Surface className="flex flex-col gap-1.5 p-4">
              <p className="text-[15px] font-semibold text-gl-fg">Gaitens Leisure Group Ltd</p>
              <p className="text-[13px] leading-[18px] text-gl-muted">
                Licence, insurance and fire certificates are in the{' '}
                <Link href="/handbook" className="font-semibold text-gl-fg underline-offset-2 hover:underline">
                  Handbook
                </Link>
                .
              </p>
            </Surface>
          </section>

          {GROUPS.map(g => (
            <section key={g.title}>
              <SectionLabel className={g.className}>{g.title}</SectionLabel>
              <Surface>
                <ul className="divide-y divide-gl-hairline">
                  {g.roles.flatMap(r =>
                    r.people.map(person => (
                      <li key={`${r.title}-${person}`} className="flex items-center gap-3 px-3.5 py-3">
                        <Avatar name={person === 'TBN' ? '?' : person} className="size-9 text-xs" />
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-[15px] font-semibold text-gl-fg">
                            {person === 'TBN' ? 'To be named' : person}
                          </span>
                          <span className="truncate text-[13px] text-gl-muted">{r.title}</span>
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </Surface>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
