// Database type definitions for Gaitens Leisure Portal

export type UserRole = 'staff' | 'manager' | 'admin' | 'maintenance'

export interface User {
  id: string
  name: string
  staffCode: string // 4 digit code
  role: UserRole
  site: string | null
  createdAt: string
  last_login_at?: string | null
  active: boolean
  /** Times user accepted Barred List disclaimer (see scripts/55-*.sql). */
  barredDisclaimerAcceptCount?: number
  barredDisclaimerLastAcceptedAt?: string | null
  /** V2: on the maintenance team as well as their normal role (scripts/78). */
  isMaintenance?: boolean
  /** V2: approves and declines time off (scripts/80). Other managers only see requests. */
  approvesTimeOff?: boolean
  /** V2: venues this person may cash up at (scripts/83). Managers and admins always can. */
  cashUpVenues?: string[]
}

/** V2 cash ups (scripts/83). Money is whole pence. Venue is 'garrison' | 'spirits' | 'bassment'. */
export interface Till {
  id: string
  venue: string
  name: string
  sortOrder: number
  active: boolean
  createdAt: string
}

export interface CashUp {
  id: string
  venue: string
  tillId: string
  tradingDate: string
  floatPence: number
  denominations: Record<string, number>
  countedPence: number
  receiptsPence: number
  payoutsPence: number
  /** Always 0 since scripts/88: Cash and Card taken are per venue and day (cash_up_takings) */
  tillCashPence: number
  tillCardPence: number
  /** The cash this till took: counted + receipts + other cash out − float */
  differencePence: number
  createdBy: string
  createdAt: string
  replacedAt: string | null
  replacedBy: string | null
  updatedBy: string | null
  updatedAt: string | null
}

/** A venue's Cash taken and Card taken for a trading day (scripts/88) */
export interface CashUpTakings {
  id: string
  venue: string
  tradingDate: string
  cashPence: number
  cardPence: number
  createdBy: string
  createdAt: string
  replacedAt: string | null
  replacedBy: string | null
  updatedBy: string | null
  updatedAt: string | null
}

export interface CashUpLine {
  id: string
  cashUpId: string
  kind: 'receipt' | 'payout'
  amountPence: number
  note: string | null
  sortOrder: number
}

export interface StockCheck {
  id: string
  venue: string
  fromDate: string
  toDate: string
  createdBy: string | null
  updatedAt: string
}

export interface StockCheckLine {
  id: string
  stockCheckId: string
  item: string
  quantity: number
  unitPricePence: number
  note: string | null
  sortOrder: number
}

export interface CashUpSettings {
  okPence: number
  offPence: number
}

export type BarDurationUnit = 'days' | 'weeks' | 'months' | 'years' | 'life'

export interface BarredPerson {
  id: string
  name: string | null
  imageUrl: string | null
  imagePath?: string | null
  reason: string
  barDurationValue: number
  barDurationUnit: BarDurationUnit
  barEndDate: string
  createdBy?: string
  createdAt: string
}

export interface HolidayRequest {
  id: string
  userId: string
  startDate: string
  endDate: string
  status: 'pending' | 'approved' | 'rejected' | 'cancelled'
  reason: string | null
  rejectionReason: string | null
  /** Set when staff requests cancellation of an approved holiday; cleared when resolved. */
  cancellationRequestedAt?: string | null
  createdAt: string
  updatedAt: string
}

export interface HolidayCalendarEvent {
  id: string
  userId: string
  date: string
  type: 'holiday' | 'approved_request'
  title: string | null
  createdAt: string
}

export interface HolidayCalendarAvailability {
  id: string
  date: string
  status: 'green' | 'yellow' | 'red'
  updatedBy: string
  updatedAt: string
  notes: string | null
}

export interface TrainingCourse {
  id: string
  title: string
  description: string | null
  videoUrl: string | null
  /** V2: the second video onwards, in watching order (videoUrl is the first). */
  extraVideoUrls?: string[]
  content: string | null
  quizQuestions: QuizQuestion[]
  site: string | null // null means available to all sites
  requiredScope?: 'none' | 'site' | 'all'
  category: string | null // Category within the site (e.g., "Golf", "Bar", "Kitchen")
  createdBy: string | null
  moduleType: 'video' | 'text' | 'guide'
  duration: number | null // Duration in minutes
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface QuizQuestion {
  question: string
  options: string[]
  correctAnswer: number
}

export interface TrainingCompletion {
  id: string
  userId: string
  courseId: string
  completedAt: string
  expiresAt: string // 365 days from completion
  score: number | null
}

export interface Notice {
  id: string
  title: string
  content: string
  attachments: string[] | null
  createdAt: string
  expiresAt: string | null
  pinned: boolean
  createdBy: string
}

export type AchievementRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary'

export interface Achievement {
  id: string
  name: string
  description: string | null
  imageUrl: string | null
  requiresProgress: boolean
  requiredCount: number
  rarity?: AchievementRarity
  createdAt: string
  updatedAt: string
}

export interface UserAchievement {
  id: string
  userId: string
  achievementId: string
  currentProgress: number
  completed: boolean
  awardedBy: string | null
  awardedAt: string
  achievement?: Achievement
}

export type BadgeRequestStatus = 'pending' | 'approved' | 'declined'

export interface BadgeRequest {
  id: string
  userId: string
  achievementId: string
  status: BadgeRequestStatus
  rejectionReason: string | null
  resolvedBy: string | null
  resolvedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface Grievance {
  id: string
  userId: string
  subject: string
  content: string
  employeeName: string
  relatesToEmployment: string
  howToResolve: string
  otherParties: string
  whatHasBeenDone: string
  status: 'submitted' | 'in_review' | 'resolved'
  createdAt: string
  updatedAt: string
}

export interface Idea {
  id: string
  userId: string
  venue: 'Garrison' | 'Spirits' | 'Bassment' | 'All'
  title: string
  description: string
  imageUrl?: string | null
  imagePath?: string | null
  status: 'submitted' | 'under_review' | 'implemented' | 'rejected'
  createdAt: string
  updatedAt: string
  voteTotal?: number
  userVote?: 1 | -1 | null
}

export type AppFeedbackCategory = 'feature' | 'issue' | 'question'

export type AppFeedbackAdminStatus = 'open' | 'denied' | 'working_on_it' | 'completed'

export interface AppFeedback {
  id: string
  userId: string
  category: AppFeedbackCategory
  title: string
  description: string
  adminStatus: AppFeedbackAdminStatus
  adminComment: string | null
  createdAt: string
  updatedAt: string
  submitterName?: string
}

export interface AnonymousReport {
  id: string
  note: string
  reportDate: string
  status: 'submitted' | 'in_review' | 'resolved'
  createdAt: string
  updatedAt: string
}

export interface UpcomingEvent {
  id: string
  title: string
  description: string | null
  eventDate: string
  eventTime: string | null
  location: string | null
  imageUrl: string | null
  imagePath: string | null
  /** V2: staff can RSVP (scripts/74-create-event-rsvps.sql) */
  rsvpEnabled?: boolean
  createdBy: string
  createdAt: string
  updatedAt: string
}

export type EventRsvpStatus = 'going' | 'maybe' | 'not_going'

export interface EventRsvp {
  id: string
  eventId: string
  userId: string
  status: EventRsvpStatus
  createdAt: string
  updatedAt: string
}

/** V2 public thank-you (scripts/75-create-shoutouts.sql) */
export interface Shoutout {
  id: string
  fromUserId: string
  toUserId: string
  reason: string | null
  message: string
  createdAt: string
}

export interface IdeaVote {
  id: string
  ideaId: string
  userId: string
  vote: 1 | -1 // 1 for upvote, -1 for downvote
  createdAt: string
}

export interface EmployeeVote {
  id: string
  voterId: string
  nomineeId: string
  reason: string | null
  month: string // Format: YYYY-MM
  createdAt: string
}

export interface EmployeeWinner {
  id: string
  userId: string
  month: string // Format: YYYY-MM
  type: 'staff_pick' | 'manager_pick'
  createdAt: string
}

export interface Meeting {
  id: string
  title: string
  description: string | null
  requestedBy: string
  requestedFor: string
  status: 'pending' | 'accepted' | 'reschedule_requested' | 'reschedule_proposed' | 'cancelled'
  suggestedDate: string
  suggestedTime: string | null
  meetingDate: string | null
  meetingTime: string | null
  rescheduleReason: string | null
  lastActionBy: string | null
  createdAt: string
  updatedAt: string
}

export interface Disciplinary {
  id: string
  userId: string
  createdBy: string
  reason: string | null
  createdAt: string
}

export interface Message {
  id: string
  userId: string
  content: string
  createdAt: string
}

export interface DailyCheckIn {
  id: string
  userId: string
  checkInDate: string
  createdAt: string
}

export interface UserStreak {
  id: string
  userId: string
  currentStreak: number
  longestStreak: number
  lastCheckInDate: string | null
  updatedAt: string
}

export type MaintenanceVenue = 'Garrison' | 'Spirits' | 'Bassment' | 'Other'
export type MaintenanceShiftStatus = 'open' | 'closed'

export interface MaintenanceShift {
  id: string
  userId: string
  /** No longer asked at clock-in — GPS location is the source of truth. Kept for old rows. */
  venue: MaintenanceVenue | null
  clockInAt: string
  clockInLat: number | null
  clockInLng: number | null
  clockInAccuracy: number | null
  clockOutAt: string | null
  clockOutLat: number | null
  clockOutLng: number | null
  clockOutAccuracy: number | null
  notes: string | null
  photos: string[]
  status: MaintenanceShiftStatus
  closedByAdmin: boolean
  /** Manager/admin who last corrected this shift's times. */
  editedById: string | null
  editedAt: string | null
  createdAt: string
  updatedAt: string
  /** Present on admin log responses (joined from users). */
  user?: { id: string; name: string; role?: UserRole } | null
  editor?: { id: string; name: string } | null
  /** Joined from maintenance_breaks. */
  breaks?: MaintenanceBreak[]
}

export interface MaintenanceBreak {
  id: string
  shiftId: string
  startAt: string
  /** Null while the break is in progress. */
  endAt: string | null
  createdAt: string
}

export interface MaintenanceRotaShift {
  id: string
  userId: string
  date: string
  startTime: string | null
  endTime: string | null
  notes: string | null
  createdBy: string | null
  createdAt: string
  updatedAt: string
  /** Present on admin responses (joined from users). */
  user?: { id: string; name: string; role?: UserRole } | null
}

export interface BlogPost {
  id: string
  slug: string
  title: string
  excerpt: string | null
  body: string
  published: boolean
  publishedAt: string | null
  /** When published, staff users can see the post on /blog if true. */
  visibleToStaff: boolean
  /** When published, managers can see the post on /blog if true. */
  visibleToManager: boolean
  /** When published, admins can see the post on /blog if true. */
  visibleToAdmin: boolean
  createdBy: string
  createdAt: string
  updatedAt: string
}
