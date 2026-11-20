/** Lesson content helpers, ported as-is from the V1 TrainingManagement editor. */

export interface ContentSection {
  title: string
  body: string
}

export const emptySection = (): ContentSection => ({ title: '', body: '' })

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** Sections → HTML: an <h2> per titled section, paragraphs split on blank lines. */
export function sectionsToHtml(sections: ContentSection[]): string {
  return sections
    .map(s => {
      const parts: string[] = []
      if (s.title.trim()) parts.push(`<h2>${escapeHtml(s.title.trim())}</h2>`)
      if (s.body.trim()) {
        const paragraphs = s.body
          .trim()
          .split(/\n\n+/)
          .map(p => `<p>${escapeHtml(p.trim()).replace(/\n/g, '<br />')}</p>`)
          .filter(p => p !== '<p></p>')
        if (paragraphs.length) parts.push(paragraphs.join('\n'))
      }
      return parts.join('\n')
    })
    .filter(s => s.trim())
    .join('\n\n')
}

function stripToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<p[^>]*>/gi, '')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim()
}

/** HTML → editable sections (splits on h2/h3). */
export function htmlToSections(html: string | null | undefined): ContentSection[] {
  if (!html?.trim()) return [emptySection()]
  if (/<h[23][\s>]/i.test(html)) {
    const sections = html
      .split(/(?=<h[23][\s>])/i)
      .filter(p => p.trim())
      .map(part => {
        const heading = part.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/i)
        return {
          title: heading ? heading[1].replace(/<[^>]+>/g, '').trim() : '',
          body: stripToText(part.replace(/<h[23][^>]*>[\s\S]*?<\/h[23]>/i, '')),
        }
      })
      .filter(s => s.title || s.body)
    if (sections.length) return sections
  }
  return [{ title: '', body: stripToText(html) || html.trim() }]
}
