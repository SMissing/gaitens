import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { SESSION_COOKIE_NAME, ROLE_COOKIE_NAME } from '@/lib/session-constants'

// Maintenance accounts are bare-bones: their dashboard plus the fix requests (V2).
const MAINTENANCE_ALLOWED_PREFIXES = ['/dashboard', '/maintenance', '/fix', '/rota', '/log']

// Legacy pages that have a V2 screen. Sending people on keeps them out of the old dock when
// they arrive from a bookmark, a notification or an old link. The legacy meetings table is
// empty, so /manager/meetings goes to V2 team meetings too.
const LEGACY_TO_V2: Record<string, string> = {
  '/manager/staff': '/manage/staff',
  '/manager/barred': '/manage/barred',
  '/manager/badge-requests': '/manage/approvals?tab=badges',
  '/manager/achievements': '/manage/badges',
  '/manager/achievements/create': '/manage/badges',
  '/admin/achievements': '/manage/badges',
  '/achievements/award': '/manage/badges',
  '/manager/staff-training': '/manage/training',
  '/manager/training': '/manage/training-content',
  '/manager/maintenance': '/manage/maintenance-log',
  '/manager/management-calendar': '/manage/calendar',
  '/manager/meetings': '/manage/meetings',
  '/admin/holidays/approve': '/manage/approvals',
  '/admin/disciplinaries': '/manage/disciplinaries',
  '/admin/employee-of-the-month': '/manage/eotm',
  '/admin/maintenance-rota': '/manage/maintenance-rota',
  '/holidays/upcoming': '/holidays',
}

// Lets the root layout pick V2 or legacy chrome on the first server render
function next(request: NextRequest) {
  const headers = new Headers(request.headers)
  headers.set('x-pathname', request.nextUrl.pathname)
  return NextResponse.next({ request: { headers } })
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  if (pathname.startsWith('/login')) {
    return next(request)
  }

  if (!request.cookies.get(SESSION_COOKIE_NAME)?.value) {
    const loginUrl = new URL('/login', request.url)
    const from = pathname + search
    if (from && from !== '/login') {
      loginUrl.searchParams.set('from', from)
    }
    return NextResponse.redirect(loginUrl)
  }

  const role = request.cookies.get(ROLE_COOKIE_NAME)?.value
  if (
    role === 'maintenance' &&
    !MAINTENANCE_ALLOWED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  const v2Target = LEGACY_TO_V2[pathname.replace(/\/$/, '')]
  if (v2Target) {
    return NextResponse.redirect(new URL(v2Target, request.url))
  }

  return next(request)
}

export const config = {
  matcher: [
    '/((?!api/|_next/static|_next/image|favicon.ico|manifest.json|sw\\.js|icons/|logos/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)',
  ],
}
