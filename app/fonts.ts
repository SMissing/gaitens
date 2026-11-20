import { GeistSans } from 'geist/font/sans'
import { Roboto_Condensed } from 'next/font/google'

/** V2 body font (Figma: Geist Regular / Medium / SemiBold / Bold). Exposes --font-geist-sans. */
export const geist = GeistSans

/** V2 display font for titles, kickers and big numbers (Figma: Roboto Condensed Bold / Black). */
export const robotoCondensed = Roboto_Condensed({
  subsets: ['latin'],
  weight: ['700', '900'],
  variable: '--font-roboto-condensed',
  display: 'swap',
})
