/**
 * Switches for V2 features that are built but not shown yet. Turning one off only hides the
 * links to it; its pages, APIs and data stay in place. See HIDDEN_FEATURES.md.
 */
export const FEATURES = {
  /**
   * QR security checkpoints (Quick actions › Scan a checkpoint, Manage › Checkpoints).
   * Hidden on 2026-11-20: late-check alerts need the every-5-minutes cron, which needs Vercel Pro.
   */
  checkpoints: false,
} as const
