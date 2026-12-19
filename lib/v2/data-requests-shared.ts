/** Staff questions about their own data, and complaints (UK GDPR rights). Admins answer them. */
export const REQUEST_KINDS = ['copy', 'correct', 'delete', 'complaint', 'question'] as const
export type RequestKind = (typeof REQUEST_KINDS)[number]
export const REQUEST_STATUSES = ['open', 'in_progress', 'done'] as const
export type RequestStatus = (typeof REQUEST_STATUSES)[number]

export const KIND_LABEL: Record<RequestKind, string> = {
  copy: 'A copy of my data',
  correct: 'Correct something',
  delete: 'Delete something',
  complaint: 'Make a complaint',
  question: 'Ask a question',
}

export const STATUS_LABEL: Record<RequestStatus, string> = {
  open: 'Open',
  in_progress: 'In progress',
  done: 'Done',
}

/** UK GDPR: answer within one month. */
export const RESPONSE_DAYS = 30

export interface DataRequest {
  id: string
  userId: string | null
  userName: string
  kind: RequestKind
  details: string
  status: RequestStatus
  response: string | null
  handledByName: string | null
  createdAt: string
  updatedAt: string
}

export function dueBy(createdAt: string): Date {
  const d = new Date(createdAt)
  d.setDate(d.getDate() + RESPONSE_DAYS)
  return d
}
