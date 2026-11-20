/* eslint-disable @next/next/no-img-element -- decorative SVGs exported from Figma, sized exactly */

interface Glow {
  src: string
  /** Rendered SVG size and position (Figma glow box plus its blur padding) */
  size: number
  left: number
  top: number
}

/**
 * Glow sets per tab. Phone positions are the Figma ones on a 390-wide frame; desktop ones
 * sit in the main area to the right of the 240 sidebar (Figma: Desktop · Home).
 */
const VARIANTS: Record<'home' | 'calendar' | 'learn', { phone: Glow[]; desktop: Glow[] }> = {
  // Learn (Figma: Learn · path 96:1960): big cyan glow left, magenta right
  learn: {
    phone: [
      { src: '/v2/glow-a.svg', size: 560, left: -190, top: -300 },
      { src: '/v2/glow-b.svg', size: 420, left: 170, top: -230 },
    ],
    desktop: [
      { src: '/v2/glow-a.svg', size: 900, left: -284, top: -480 },
      { src: '/v2/glow-b.svg', size: 700, left: 560, top: -400 },
    ],
  },
  // Home and its sub-pages: yellow, magenta, cyan
  home: {
    phone: [
      { src: '/v2/glow-c.svg', size: 500, left: -210, top: -290 },
      { src: '/v2/glow-b.svg', size: 480, left: 70, top: -270 },
      { src: '/v2/glow-a.svg', size: 400, left: 140, top: -150 },
    ],
    desktop: [
      { src: '/v2/glow-c.svg', size: 824, left: -284, top: -480 },
      { src: '/v2/glow-b.svg', size: 790, left: 388, top: -458 },
      { src: '/v2/glow-a.svg', size: 654, left: 556, top: -326 },
    ],
  },
  // Calendar (Figma: Events 96:1872): violet and green
  calendar: {
    phone: [
      { src: '/v2/cal-glow-b.svg', size: 540, left: -170, top: -290 },
      { src: '/v2/cal-glow-a.svg', size: 400, left: 140, top: -210 },
    ],
    desktop: [
      { src: '/v2/cal-glow-b.svg', size: 900, left: -284, top: -480 },
      { src: '/v2/cal-glow-a.svg', size: 654, left: 556, top: -380 },
    ],
  },
}

/**
 * Soft venue glows and faint op-art rings behind a screen header
 * (Figma: "Venue glow" + "Header op-art" on every tab screen).
 */
export function HeaderAtmosphere({ variant = 'home' }: { variant?: keyof typeof VARIANTS }) {
  const { phone, desktop } = VARIANTS[variant]
  const glow = (g: Glow) => (
    <img
      key={g.src}
      src={g.src}
      alt=""
      width={g.size}
      height={g.size}
      className="absolute max-w-none"
      style={{ left: g.left, top: g.top, width: g.size, height: g.size }}
    />
  )

  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden print:hidden">
      <div className="lg:hidden">
        {phone.map(glow)}
        <img src="/v2/header-op-art.svg" alt="" width={390} height={260} className="absolute right-0 top-0 h-[260px] w-[390px] max-w-none" />
      </div>
      <div className="hidden lg:block">
        {desktop.map(glow)}
        <img src="/v2/header-op-art-wide.svg" alt="" width={1200} height={440} className="absolute left-0 top-0 h-[440px] w-[1200px] max-w-none" />
      </div>
    </div>
  )
}
