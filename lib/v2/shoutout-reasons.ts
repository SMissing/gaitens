/** "For being…" options on the Shout-out screen (Figma: Shout-out 66:792). */
export const SHOUTOUT_REASONS = ['Above and beyond', 'A team player', 'Calm under pressure', 'A customer hero'] as const
export type ShoutoutReason = (typeof SHOUTOUT_REASONS)[number]
