/**
 * Generated cover art for content without its own image (blog posts, photo albums).
 * The shared venue palettes from the Figma concept; picked stably from a seed string.
 */
export interface Cover {
  gradient: string
  glow: string
}

const COVERS: Cover[] = [
  // Garrison teal → cyan, mint glow
  { gradient: 'linear-gradient(150deg, #185D63 0%, #1ED1EA 100%)', glow: '#8DFFD9' },
  // Spirits ink → cyan, magenta glow
  { gradient: 'linear-gradient(150deg, #0A0A0A 0%, #00AEEF 100%)', glow: '#EC008C' },
  // Bassment night → violet, orchid glow
  { gradient: 'linear-gradient(150deg, #12001F 0%, #8B3DFF 100%)', glow: '#CC3ED0' },
  // Gaitens violet → pink, aurora glow
  { gradient: 'linear-gradient(150deg, #3A0F5C 0%, #F53AB2 100%)', glow: '#3ADD89' },
]

function hash(seed: string) {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0
  return Math.abs(h)
}

export function coverFor(seed: string): Cover {
  return COVERS[hash(seed) % COVERS.length]
}
