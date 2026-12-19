/**
 * Routes that have been rebuilt in the V2 design.
 *
 * While V2 is being built, rebuilt routes get the new shell (tab bar / sidebar) and
 * every other route keeps the legacy dock, because legacy pages still drive their
 * actions through the dock bridges (lib/*-dock-bridge.ts). Add a route here once
 * its V2 screen is done. A trailing "/*" also matches everything under the path.
 */
const V2_ROUTES = ['/dashboard', '/notices', '/blog/*', '/photo-album', '/employee-of-the-month', '/upcoming-events/*', '/past-events', '/holidays', '/holidays/book', '/rota', '/anonymous-report', '/ideas', '/app-feedback', '/shoutouts/*', '/checkpoint/*', '/scan', '/manager/checkpoints/*', '/fix', '/maintenance/*', '/training/*', '/achievements', '/you', '/you/*', '/handbook', '/businesses', '/manage/*', '/meetings/*', '/login', '/manager/notices/post', '/notices/edit/*', '/admin/blog/*', '/admin/bardisc', '/games/*', '/cash-up', '/log/*']

/** V2 routes shown full screen with no tab bar or sidebar (Figma: Stacker 71:1009). */
const FULL_SCREEN_PREFIXES = ['/games/', '/cash-up']

export function isFullScreenRoute(pathname: string | null | undefined): boolean {
  return Boolean(pathname && FULL_SCREEN_PREFIXES.some(prefix => pathname.startsWith(prefix)))
}

export function isV2Route(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return V2_ROUTES.some(route =>
    route.endsWith('/*') ? pathname.startsWith(route.slice(0, -1)) || pathname === route.slice(0, -2) : pathname === route
  )
}
