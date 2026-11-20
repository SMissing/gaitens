import { SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { FeaturedNotice, NoticeRows } from '@/components/v2/news/NoticeParts'
import type { HomeNotice } from '@/lib/v2/home-data'

/** Figma: Desktop · Home column 2 ("Latest news" + "Earlier"). Unread notices lead. */
export function LatestNews({ notices }: { notices: HomeNotice[] }) {
  const ordered = [...notices.filter(n => !n.read), ...notices.filter(n => n.read)]
  const [featured, ...rest] = ordered

  return (
    <section className="flex flex-col gap-5">
      <div>
        <SectionLabel className="text-gl-learn" aside="All news" asideHref="/notices">
          Latest news
        </SectionLabel>
        {featured ? (
          <FeaturedNotice key={featured.id} notice={featured} />
        ) : (
          <Surface className="px-3.5 py-5 text-[15px] text-gl-muted">No notices right now.</Surface>
        )}
      </div>

      {rest.length > 0 && (
        <div className="px-1">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">Earlier</h2>
          <NoticeRows notices={rest.slice(0, 3)} />
        </div>
      )}
    </section>
  )
}
