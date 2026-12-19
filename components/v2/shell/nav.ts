import {
  Ban,
  BadgeCheck,
  CalendarDays,
  Camera,
  Eye,
  GraduationCap,
  House,
  Lightbulb,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  Trophy,
  Wrench,
  User,
  type LucideIcon,
} from 'lucide-react'

import { FEATURES } from '@/lib/v2/features'

export interface NavTab {
  key: 'home' | 'calendar' | 'learn' | 'you' | 'manage'
  label: string
  href: string
  /** Where the phone tab bar goes, when it differs from the desktop sidebar */
  phoneHref?: string
  icon: LucideIcon
  /** Path prefixes that light this tab up */
  match: string[]
}

export const TABS: NavTab[] = [
  { key: 'home', label: 'Home', href: '/dashboard', icon: House, match: ['/dashboard', '/notices', '/blog', '/photo-album', '/employee-of-the-month', '/shoutouts'] },
  // Phone opens on Time off; desktop keeps the side-by-side Events | Rota | Time off view
  { key: 'calendar', label: 'Calendar', href: '/upcoming-events', phoneHref: '/holidays', icon: CalendarDays, match: ['/upcoming-events', '/past-events', '/holidays', '/rota'] },
  { key: 'learn', label: 'Learn', href: '/training', icon: GraduationCap, match: ['/training', '/achievements', '/games'] },
  { key: 'you', label: 'You', href: '/you', icon: User, match: ['/you', '/handbook', '/businesses'] },
]

export const MANAGE_TAB: NavTab = {
  key: 'manage',
  label: 'Manage',
  href: '/manage',
  icon: BadgeCheck,
  match: ['/manage', '/manager', '/admin'],
}

export function isTabActive(tab: NavTab, pathname: string) {
  return tab.match.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`))
}

export function isManagerRole(role: string | null | undefined) {
  return role === 'manager' || role === 'admin'
}

export interface QuickAction {
  label: string
  description: string
  href: string
  icon: LucideIcon
  /** Tailwind classes for the icon tile: tinted background + icon colour */
  tone: string
}

// Figma: Quick actions sheet (99:1699). Only actions that exist today are listed.
const ALL_QUICK_ACTIONS: QuickAction[] = [
  {
    label: 'Log a refusal',
    description: 'Refused a sale or entry? Three taps.',
    href: '/log/refusal',
    icon: Ban,
    tone: 'bg-gl-you/[0.16] text-gl-you',
  },
  {
    label: 'Scan a Checkpoint',
    description: 'Scan a QR code at the check stations.',
    href: '/scan',
    icon: Eye,
    tone: 'bg-gl-manage/[0.32] text-[#B58CFF]',
  },
  {
    label: 'Request a fix',
    description: 'Something broken? Tell maintenance.',
    href: '/fix',
    icon: Wrench,
    tone: 'bg-gl-green/[0.14] text-gl-green',
  },
  {
    label: 'Shout-out',
    description: 'Thank someone publicly. It shows on Home.',
    href: '/shoutouts/new',
    icon: Sparkles,
    tone: 'bg-gl-yellow/[0.14] text-gl-yellow',
  },
  {
    label: 'Photos',
    description: 'Add photos or browse the staff albums.',
    href: '/photo-album',
    icon: Camera,
    tone: 'bg-gl-learn/[0.14] text-gl-learn',
  },
  {
    label: 'Book time off',
    description: 'Pick your days on the time off calendar.',
    href: '/holidays',
    icon: CalendarDays,
    tone: 'bg-gl-green/[0.14] text-gl-green',
  },
  {
    label: 'Share an idea',
    description: 'Goes to the ideas board for votes.',
    href: '/ideas',
    icon: Lightbulb,
    tone: 'bg-gl-amber/[0.14] text-gl-amber',
  },
  {
    label: 'Vote',
    description: 'Employee of the Month',
    href: '/employee-of-the-month',
    icon: Trophy,
    tone: 'bg-gl-calendar/[0.14] text-gl-calendar',
  },
  {
    label: 'Report something',
    description: 'Private, with an anonymous option.',
    href: '/anonymous-report',
    icon: ShieldAlert,
    tone: 'bg-destructive/[0.14] text-destructive',
  },
  {
    label: 'App feedback',
    description: 'Tell us what to fix or add next.',
    href: '/app-feedback',
    icon: MessageSquare,
    tone: 'bg-gl-manage/[0.32] text-gl-manage',
  },
]

// Hidden features (lib/v2/features.ts) keep their pages but drop out of the sheet
export const QUICK_ACTIONS = ALL_QUICK_ACTIONS.filter(a => FEATURES.checkpoints || a.href !== '/scan')
