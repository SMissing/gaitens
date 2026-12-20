'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DENOMINATIONS, VENUE_LABEL, countedPence, formatPence, isOwnEarlierSend, longDay, type Counts, type Venue, type VenueDayStatus } from '@/lib/v2/cash-up'
import type { Till } from '@/types/database'
import { MoneyField, StepTitle, resultWords } from './parts'
import { WhereStep, WhenStep, type Existing } from './steps/WhereWhen'
import { DenominationStep } from './steps/DenominationStep'
import { LinesStep, type MoneyLine } from './steps/LinesStep'
import { ReviewStep } from './steps/ReviewStep'

type StepId = 'where' | 'when' | 'takings' | 'float' | `coin:${string}` | 'receipts' | 'payouts' | 'review'

/** 'takings' is skipped when someone has already put in the venue's cash and card taken for that day */
const STEPS: StepId[] = ['where', 'when', 'takings', 'float', ...DENOMINATIONS.map(d => `coin:${d.key}` as const), 'receipts', 'payouts', 'review']
const TAKINGS_STEP = STEPS.indexOf('takings')

/** The venue's Cash and Card taken for the day, as already put in by someone */
interface VenueTakings {
  cashPence: number
  cardPence: number
  createdByName: string
}
const FIRST_COIN = STEPS.indexOf(`coin:${DENOMINATIONS[0].key}`)

interface Draft {
  /** Drafts from before cash and card moved to the venue are dropped */
  v: 2
  step: number
  venue: Venue | null
  tillId: string | null
  tradingDate: string | null
  floatPence: number | null
  counts: Counts
  receipts: MoneyLine[]
  payouts: MoneyLine[]
  /** The venue's takings, typed here only if nobody had put them in for this venue and day */
  cashTakenPence: number | null
  cardTakenPence: number | null
  replacing: boolean
  /** When send was first pressed for this till and day; spots a send whose answer was lost */
  firstTriedAt?: number | null
  savedAt: number
}

const DRAFT_MAX_AGE_MS = 36 * 60 * 60 * 1000

function blankDraft(venues: Venue[]): Draft {
  return {
    v: 2,
    step: 0,
    venue: venues.length === 1 ? venues[0] : null,
    tillId: null,
    tradingDate: null,
    floatPence: null,
    counts: {},
    receipts: [],
    payouts: [],
    cashTakenPence: null,
    cardTakenPence: null,
    replacing: false,
    firstTriedAt: null,
    savedAt: Date.now(),
  }
}

const ANIMATIONS = `
@keyframes cu-bump { 0% { transform: scale(1) } 35% { transform: scale(1.08) rotate(-2deg) } 100% { transform: scale(1) } }
@keyframes cu-pop { 0% { opacity: 0; transform: translateY(8px) scale(.98) } 100% { opacity: 1; transform: none } }
@keyframes cu-stamp { 0% { opacity: 0; transform: scale(2.2) rotate(-14deg) } 60% { opacity: 1; transform: scale(.94) rotate(-8deg) } 100% { transform: scale(1) rotate(-8deg) } }
@keyframes cu-fall { 0% { transform: translateY(-10vh) rotate(0) } 100% { transform: translateY(110vh) rotate(540deg) } }
.cu-bump { animation: cu-bump .28s ease-out }
.cu-pop { animation: cu-pop .25s ease-out both }
.cu-stamp { animation: cu-stamp .5s cubic-bezier(.2,.9,.3,1.3) both }
@media (prefers-reduced-motion: reduce) { .cu-bump, .cu-pop, .cu-stamp, .cu-confetti { animation: none !important } }
`

function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        duration: 1.8 + Math.random() * 1.4,
        colour: ['#FFD400', '#3FD98C', '#EC008C', '#00AEEF', '#8B3DFF'][i % 5],
        round: i % 3 === 0,
      })),
    []
  )
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      {bits.map((b, i) => (
        <span
          key={i}
          className={cn('cu-confetti absolute top-0 block size-2.5', b.round ? 'rounded-full' : 'rounded-[2px]')}
          style={{ left: `${b.left}%`, background: b.colour, animation: `cu-fall ${b.duration}s ${b.delay}s ease-in both` }}
        />
      ))}
    </div>
  )
}

/** After sending: the venue's result once every till is in, or how many are in so far */
function VenueDayResult({ venue, status }: { venue: Venue; status: VenueDayStatus }) {
  if (status.differencePence != null) {
    return (
      <>
        <p className={cn('font-display text-[40px] font-black uppercase leading-[44px]', status.differencePence < 0 ? 'text-gl-red' : 'text-gl-green')}>
          {resultWords(status.differencePence)}
        </p>
        <p className="text-[15px] text-gl-muted">
          {VENUE_LABEL[venue]}: all {status.tillsTotal} till{status.tillsTotal === 1 ? '' : 's'} in
        </p>
      </>
    )
  }
  return (
    <>
      <p className="font-display text-[40px] font-black uppercase leading-[44px] text-gl-fg">
        {status.tillsIn} of {status.tillsTotal} tills in
      </p>
      <p className="max-w-[320px] text-[15px] text-gl-muted">{VENUE_LABEL[venue]}’s up or down shows once every till is counted.</p>
    </>
  )
}

/**
 * The cash up, one full-screen card per step: where → when → the venue's cash and card taken (first
 * till of the venue's day only) → float → 1p … £50 → receipts → other cash out → review. Kept on the phone as it goes, so a closed tab carries on.
 */
export function CashUpFlow({
  userId,
  venues,
  tills,
  lastFloats,
  isManager,
  today,
  exitHref,
}: {
  userId: string
  venues: Venue[]
  tills: Till[]
  lastFloats: Record<string, number>
  isManager: boolean
  today: string
  exitHref: string
}) {
  const storageKey = `gl.cashUp.draft.${userId}`
  const [draft, setDraft] = useState<Draft>(() => blankDraft(venues))
  const [resume, setResume] = useState<Draft | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [existing, setExisting] = useState<Existing | null | undefined>(null)
  /** undefined while checking */
  const [venueTakings, setVenueTakings] = useState<VenueTakings | null | undefined>(null)
  const [blocked, setBlocked] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ venueDay: VenueDayStatus | null } | null>(null)
  const scroller = useRef<HTMLDivElement>(null)

  // Pick up a saved draft once, on the phone only
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      const saved = raw ? (JSON.parse(raw) as Draft) : null
      if (saved && saved.v === 2 && Date.now() - saved.savedAt < DRAFT_MAX_AGE_MS && (saved.step > 0 || saved.tillId)) {
        // Drop anything that no longer exists (a retired till, a venue taken away)
        const tillOk = saved.tillId && tills.some(t => t.id === saved.tillId && t.venue === saved.venue)
        if (saved.venue && venues.includes(saved.venue) && tillOk) setResume(saved)
      }
    } catch {
      // A broken draft is just ignored
    }
    setLoaded(true)
  }, [storageKey, tills, venues])

  // Save as it goes
  useEffect(() => {
    if (!loaded || resume || done) return
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ...draft, savedAt: Date.now() }))
    } catch {
      // Private browsing or full storage: carry on without saving
    }
  }, [draft, loaded, resume, done, storageKey])

  const update = (changes: Partial<Draft>) => setDraft(d => ({ ...d, ...changes }))
  const stepId = STEPS[draft.step]
  const till = tills.find(t => t.id === draft.tillId) ?? null

  // Is this till and day already done, and are the venue's takings in? Asked whenever either changes.
  useEffect(() => {
    if (!draft.tillId || !draft.tradingDate) {
      setExisting(null)
      setVenueTakings(null)
      return
    }
    let live = true
    setExisting(undefined)
    setVenueTakings(undefined)
    fetch(`/api/cash-up/exists?tillId=${draft.tillId}&date=${draft.tradingDate}`)
      .then(r => (r.ok ? r.json() : { existing: null, takings: null }))
      .then(d => {
        if (!live) return
        setExisting(d.existing ?? null)
        setVenueTakings(d.takings ?? null)
      })
      .catch(() => {
        if (!live) return
        setExisting(null)
        setVenueTakings(null)
      })
    return () => {
      live = false
    }
  }, [draft.tillId, draft.tradingDate])

  // A new step starts at the top with nothing holding it
  useEffect(() => {
    setBlocked(null)
    setError(null)
    scroller.current?.scrollTo({ top: 0 })
  }, [draft.step])

  // The float is counted along with the takings, so it's taken off everything shown
  const counted = countedPence(draft.counts) - (draft.floatPence ?? 0)
  const coinBlocked = useCallback((b: boolean) => setBlocked(b ? 'Fix the bag value first' : null), [])

  function canGoOn(): string | null {
    switch (stepId) {
      case 'where':
        return draft.venue && draft.tillId ? null : 'Pick the till'
      case 'when':
        if (!draft.tradingDate) return 'Pick the date'
        if (draft.tradingDate > today) return 'That date hasn’t happened yet'
        if (existing === undefined || venueTakings === undefined) return 'Checking…'
        if (existing && !draft.replacing) return isManager ? 'Already done: replace it or pick another day' : 'Already done for this day'
        return null
      case 'float':
        return draft.floatPence == null ? 'Put in the float' : null
      case 'takings':
        return draft.cashTakenPence == null || draft.cardTakenPence == null ? 'Put in cash and card taken' : null
      default:
        return blocked
    }
  }
  const holdReason = canGoOn()

  const askTakings = venueTakings === null
  const go = (step: number, dir: 1 | -1 = 1) => {
    let to = Math.max(0, Math.min(STEPS.length - 1, step))
    if (to === TAKINGS_STEP && !askTakings) to += dir
    update({ step: to })
  }
  const next = () => !holdReason && go(draft.step + 1, 1)
  const back = () => go(draft.step - 1, -1)
  const goTo = (s: 'where' | 'when' | 'takings' | 'float' | 'coins' | 'receipts' | 'payouts') => go(s === 'coins' ? FIRST_COIN : STEPS.indexOf(s))

  // Resumed on the takings step but someone has put them in since: move on
  useEffect(() => {
    if (stepId === 'takings' && venueTakings) setDraft(d => ({ ...d, step: TAKINGS_STEP + 1 }))
  }, [stepId, venueTakings])

  // Swipe between coin cards
  const touch = useRef<{ x: number; y: number } | null>(null)
  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current
    touch.current = null
    if (!start || !stepId.startsWith('coin:')) return
    const dx = e.changedTouches[0].clientX - start.x
    const dy = e.changedTouches[0].clientY - start.y
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx)) return
    if (dx < 0) next()
    else back()
  }

  async function submit() {
    if (!draft.venue || !draft.tillId || !draft.tradingDate || draft.floatPence == null) return
    const sendTakings = askTakings && draft.cashTakenPence != null && draft.cardTakenPence != null
    setBusy(true)
    setError(null)
    const firstTriedAt = draft.firstTriedAt ?? Date.now()
    if (draft.firstTriedAt == null) update({ firstTriedAt })
    const res = await fetch('/api/cash-up', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        venue: draft.venue,
        tillId: draft.tillId,
        tradingDate: draft.tradingDate,
        floatPence: draft.floatPence,
        counts: draft.counts,
        receipts: draft.receipts.map(l => ({ amountPence: l.amountPence, note: l.note || null })),
        payouts: draft.payouts,
        ...(sendTakings ? { takings: { cashPence: draft.cashTakenPence, cardPence: draft.cardTakenPence } } : {}),
        ...(draft.replacing && existing ? { replaceId: existing.id } : {}),
      }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    if (res?.status === 409) {
      // Maybe our own earlier send got through and only its answer was lost: look before saying no
      const now = await fetch(`/api/cash-up/exists?tillId=${draft.tillId}&date=${draft.tradingDate}`)
        .then(r => (r.ok ? r.json() : null))
        .catch(() => null)
      setBusy(false)
      if (!now) return setError('That didn’t send. Check your signal and try again; nothing is lost.')
      const live = (now.existing ?? null) as Existing | null
      if (!isOwnEarlierSend(live, userId, firstTriedAt)) {
        // Someone else's (or it changed): back to the date, where it's flagged as already done
        setExisting(live)
        update({ replacing: false, firstTriedAt: null, step: STEPS.indexOf('when') })
        return
      }
    } else {
      setBusy(false)
      if (res?.status === 400 && data?.needTakings) {
        // Nobody has put the venue's takings in after all: ask for them
        setVenueTakings(null)
        update({ step: TAKINGS_STEP })
        return
      }
      if (!res?.ok) return setError(data?.error ?? 'That didn’t send. Check your signal and try again; nothing is lost.')
    }
    try {
      localStorage.removeItem(storageKey)
    } catch {}
    let venueDay = (data?.venueDay ?? null) as VenueDayStatus | null
    if (!venueDay && res?.status === 409) {
      // Our earlier send got through: ask where the venue's day is now
      venueDay = await fetch(`/api/cash-up/venue-day?venue=${draft.venue}&date=${draft.tradingDate}`)
        .then(r => (r.ok ? r.json() : null))
        .then(d => d?.venueDay ?? null)
        .catch(() => null)
    }
    setDone({ venueDay })
  }

  function startAgain() {
    try {
      localStorage.removeItem(storageKey)
    } catch {}
    setResume(null)
    setDone(null)
    setExisting(null)
    setVenueTakings(null)
    setDraft(blankDraft(venues))
  }

  const progress = (draft.step + 1) / STEPS.length

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-gl-ink">
      <style>{ANIMATIONS}</style>

      {/* Header: back, progress, close */}
      <div className="shrink-0 px-4 pt-[max(env(safe-area-inset-top),12px)]">
        <div className="mx-auto flex w-full max-w-[560px] items-center gap-3 py-2">
          <button
            type="button"
            onClick={back}
            disabled={draft.step === 0 || !!done || !!resume}
            aria-label="Back a step"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gl-surface text-gl-fg disabled:opacity-0"
          >
            <ArrowLeft className="size-5" />
          </button>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-gl-surface" role="progressbar" aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={draft.step + 1}>
            <div className="h-full rounded-full bg-gl-yellow transition-[width] duration-300" style={{ width: `${(done ? 1 : progress) * 100}%` }} />
          </div>
          <Link href={exitHref} aria-label="Close. Your count stays saved on this phone" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gl-surface text-gl-fg">
            <X className="size-5" />
          </Link>
        </div>
      </div>

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="mx-auto w-full max-w-[560px] pb-8 pt-4">
          {!loaded ? null : done ? (
            <div className="flex flex-col items-center gap-5 pt-10 text-center">
              <Confetti />
              <div className="cu-stamp rounded-[14px] border-[5px] border-gl-green px-6 py-3 font-display text-[44px] font-black uppercase leading-none tracking-[0.04em] text-gl-green">
                Cashed up
              </div>
              <p className="pt-4 text-[17px] text-gl-muted">
                {till?.name} · {draft.tradingDate ? longDay(draft.tradingDate) : ''}
              </p>
              {done.venueDay && draft.venue && <VenueDayResult venue={draft.venue} status={done.venueDay} />}
              <p className="max-w-[320px] text-[15px] text-gl-muted">Nice one. It’s saved and the managers can see it.</p>
              <div className="mt-4 flex w-full flex-col gap-2.5">
                <button type="button" onClick={startAgain} className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink">
                  Cash up another till
                </button>
                <Link href={exitHref} className="rounded-[14px] bg-gl-surface px-4 py-[15px] text-base font-semibold text-gl-fg">
                  Done
                </Link>
              </div>
            </div>
          ) : resume ? (
            <div className="flex flex-col gap-3 pt-6">
              <StepTitle kicker="Welcome back" title="Carry on?">
                You were part way through cashing up {tills.find(t => t.id === resume.tillId)?.name ?? 'a till'}
                {resume.tradingDate ? ` for ${longDay(resume.tradingDate)}` : ''}. Cash so far, float off: {formatPence(countedPence(resume.counts) - (resume.floatPence ?? 0))}.
              </StepTitle>
              <button
                type="button"
                onClick={() => {
                  setDraft(resume)
                  setResume(null)
                }}
                className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink"
              >
                Carry on where I left off
              </button>
              <button type="button" onClick={startAgain} className="rounded-[14px] bg-gl-surface px-4 py-[15px] text-base font-semibold text-gl-fg">
                Start again
              </button>
            </div>
          ) : (
            <div key={draft.step} className="cu-pop">
              {stepId === 'where' && (
                <WhereStep
                  isManager={isManager}
                  venues={venues}
                  tills={tills}
                  venue={draft.venue}
                  tillId={draft.tillId}
                  onVenue={v => update({ venue: v, tillId: null, replacing: false, firstTriedAt: null, cashTakenPence: null, cardTakenPence: null })}
                  onTill={id =>
                    update({
                      tillId: id,
                      replacing: false,
                      firstTriedAt: null,
                      // Offer last time's float for this till
                      floatPence: draft.tillId === id ? draft.floatPence : lastFloats[id] ?? null,
                    })
                  }
                />
              )}
              {stepId === 'when' && till && (
                <WhenStep
                  tillName={till.name}
                  date={draft.tradingDate}
                  today={today}
                  existing={existing}
                  isManager={isManager}
                  replacing={draft.replacing}
                  onDate={d => update({ tradingDate: d, replacing: false, firstTriedAt: null, cashTakenPence: null, cardTakenPence: null })}
                  onReplace={r => update({ replacing: r })}
                />
              )}
              {stepId === 'takings' && draft.venue && draft.tradingDate && (
                <div className="flex flex-col gap-4">
                  <StepTitle kicker={`${VENUE_LABEL[draft.venue]} · ${longDay(draft.tradingDate)}`} title={`What did ${VENUE_LABEL[draft.venue]} take?`}>
                    The whole venue’s cash and card, off the end-of-day report. You’re the first to cash up here for this day, so it’s only asked once.
                  </StepTitle>
                  <MoneyField label="Cash taken" value={draft.cashTakenPence} onChange={p => update({ cashTakenPence: p })} />
                  <MoneyField label="Card taken" value={draft.cardTakenPence} onChange={p => update({ cardTakenPence: p })} />
                </div>
              )}
              {stepId === 'float' && (
                <div className="flex flex-col">
                  <StepTitle kicker={till?.name} title="What was the float?">
                    The cash put in this till at the start of the day.
                  </StepTitle>
                  <MoneyField label="Float" value={draft.floatPence} onChange={p => update({ floatPence: p })} />
                  {draft.tillId && lastFloats[draft.tillId] != null && (
                    <button
                      type="button"
                      onClick={() => update({ floatPence: lastFloats[draft.tillId!] })}
                      className={cn(
                        'mt-3 self-start rounded-full border px-4 py-2 text-sm font-semibold',
                        draft.floatPence === lastFloats[draft.tillId] ? 'border-gl-green/50 text-gl-green' : 'border-gl-hairline text-gl-fg'
                      )}
                    >
                      Same as last time: {formatPence(lastFloats[draft.tillId])}
                    </button>
                  )}
                </div>
              )}
              {stepId.startsWith('coin:') &&
                (() => {
                  const i = draft.step - FIRST_COIN
                  const d = DENOMINATIONS[i]
                  return (
                    <DenominationStep
                      denom={d}
                      index={i}
                      count={draft.counts[d.key] ?? 0}
                      onChange={n => setDraft(cur => ({ ...cur, counts: { ...cur.counts, [d.key]: n } }))}
                      onBlocked={coinBlocked}
                    />
                  )
                })()}
              {stepId === 'receipts' && (
                <LinesStep kind="receipt" lines={draft.receipts} onChange={l => update({ receipts: l })} onBlocked={setBlocked} />
              )}
              {stepId === 'payouts' && <LinesStep kind="payout" lines={draft.payouts} onChange={l => update({ payouts: l })} onBlocked={setBlocked} />}
              {stepId === 'review' && draft.venue && till && draft.tradingDate && draft.floatPence != null && (
                <ReviewStep
                  data={{
                    venue: draft.venue,
                    tillName: till.name,
                    tradingDate: draft.tradingDate,
                    floatPence: draft.floatPence,
                    counts: draft.counts,
                    receipts: draft.receipts,
                    payouts: draft.payouts,
                    takings: askTakings
                      ? draft.cashTakenPence != null && draft.cardTakenPence != null
                        ? { cashPence: draft.cashTakenPence, cardPence: draft.cardTakenPence, by: null }
                        : null
                      : venueTakings
                        ? { cashPence: venueTakings.cashPence, cardPence: venueTakings.cardPence, by: venueTakings.createdByName }
                        : null,
                    replacing: draft.replacing && !!existing,
                  }}
                  goTo={goTo}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom bar: running total and Next */}
      {loaded && !done && !resume && (
        <div className="shrink-0 border-t border-gl-hairline bg-gl-ink/95 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 backdrop-blur">
          <div className="mx-auto flex w-full max-w-[560px] flex-col gap-2">
            {error && <p className="text-center text-[13px] font-semibold text-gl-red">{error}</p>}
            <div className="flex items-center gap-3">
              <div className="flex min-w-0 flex-col">
                <span className="text-xs font-semibold uppercase tracking-[0.08em] text-gl-subtle">Cash so far · float off</span>
                <span key={counted} className={cn('cu-bump font-display text-[26px] font-black tabular-nums leading-8', counted < 0 ? 'text-gl-muted' : 'text-gl-fg')}>
                  {formatPence(counted)}
                </span>
              </div>
              {stepId === 'review' ? (
                <button
                  type="button"
                  onClick={submit}
                  disabled={busy}
                  className="ml-auto flex flex-1 items-center justify-center rounded-[14px] bg-gl-green px-4 py-[15px] text-base font-bold text-gl-ink disabled:opacity-60"
                >
                  {busy ? 'Sending…' : 'Submit cash up'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={next}
                  disabled={!!holdReason}
                  className="ml-auto flex flex-1 items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-bold text-gl-ink transition-[filter,opacity] active:brightness-95 disabled:opacity-40"
                >
                  {holdReason && holdReason !== 'Checking…' ? holdReason : 'Next'}
                  {!holdReason && <ArrowRight className="size-5" strokeWidth={2.6} />}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
