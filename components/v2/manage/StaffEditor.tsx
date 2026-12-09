'use client'

import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { CalendarCheck, Check, Coins, Trash2, Wrench } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ROLE_LABEL } from '@/lib/v2/format'
import { CASH_UP_VENUES, VENUE_LABEL, type Venue } from '@/lib/v2/cash-up'
import { Avatar } from '@/components/v2/ui/primitives'
import { Field, TextInput, ToggleRow } from '@/components/v2/ui/form'
import type { UserRole } from '@/types/database'

const SITES = ['Garrison', 'Spirits', 'Bassment', 'Security']

function CheckRow({
  checked,
  onChange,
  icon,
  title,
  hint,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  icon: ReactNode
  title: string
  hint: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-start gap-3 rounded-[18px] border border-gl-hairline bg-gl-surface p-3.5 text-left"
    >
      <span
        className={cn(
          'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border-2',
          checked ? 'border-gl-fg bg-gl-fg text-gl-ink' : 'border-gl-subtle'
        )}
      >
        {checked && <Check className="size-4" strokeWidth={3} />}
      </span>
      <span className="flex flex-col gap-1">
        <span className="flex items-center gap-1.5 text-base font-semibold text-gl-fg">
          {icon} {title}
        </span>
        <span className="text-[13px] leading-5 text-gl-muted">{hint}</span>
      </span>
    </button>
  )
}

export interface EditableStaff {
  id: string
  name: string
  role: UserRole
  site: string | null
  staffCode: string | null
  active: boolean
  isMaintenance: boolean
  approvesTimeOff?: boolean
  cashUpVenues?: string[]
  createdAt: string
}

/**
 * Figma: Edit staff (127:1711). Also used to add someone. Roles offered follow the API:
 * managers can set staff (and the legacy maintenance role); admins can set anything.
 */
export function StaffEditor({
  staff,
  roles,
  canSeeCode,
  canSetApprover = false,
}: {
  staff?: EditableStaff
  roles: UserRole[]
  canSeeCode: boolean
  /** Admins pick who approves time off */
  canSetApprover?: boolean
}) {
  const router = useRouter()
  const [name, setName] = useState(staff?.name ?? '')
  const [site, setSite] = useState<string | null>(staff?.site && staff.site !== 'Maintenance' ? staff.site : null)
  const [role, setRole] = useState<UserRole>(staff?.role ?? 'staff')
  const [code, setCode] = useState(canSeeCode ? staff?.staffCode ?? '' : '')
  const [isMaintenance, setIsMaintenance] = useState(staff?.isMaintenance ?? false)
  const [active, setActive] = useState(staff?.active ?? true)
  const [approvesTimeOff, setApprovesTimeOff] = useState(staff?.approvesTimeOff ?? false)
  const [cashUpVenues, setCashUpVenues] = useState<Venue[]>(CASH_UP_VENUES.filter(v => staff?.cashUpVenues?.includes(v)))
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    if (!name.trim()) return setError('Add their name.')
    if ((!staff || code) && !/^\d{4}$/.test(code)) return setError('The login code must be 4 digits.')
    setBusy('save')
    setError(null)
    const body: Record<string, unknown> = { name: name.trim(), role, site, isMaintenance }
    if (code && (!staff || code !== staff.staffCode)) body.staffCode = code
    if (staff) body.active = active
    // Managers and admins can always cash up, so only send the venues for everyone else
    if (role !== 'manager' && role !== 'admin' && (staff || cashUpVenues.length > 0)) body.cashUpVenues = cashUpVenues
    if (staff && canSetApprover && approvesTimeOff !== (staff.approvesTimeOff ?? false)) body.approvesTimeOff = approvesTimeOff
    const res = await fetch(staff ? `/api/staff/${staff.id}` : '/api/staff', {
      method: staff ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    router.push('/manage/staff')
    router.refresh()
  }

  async function remove() {
    if (!staff) return
    setBusy('delete')
    setError(null)
    const res = await fetch(`/api/staff/${staff.id}`, { method: 'DELETE' }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok) {
      setConfirmDelete(false)
      return setError(data?.error ?? 'That didn’t delete. Try deactivating them instead.')
    }
    router.push('/manage/staff')
    router.refresh()
  }

  const roleOptions = roles.filter(r => r !== 'maintenance' || role === 'maintenance')

  return (
    <div className="flex flex-col gap-4">
      {staff && (
        <div className="flex items-center gap-3.5 rounded-[18px] border border-gl-hairline bg-gl-surface p-3.5">
          <Avatar name={staff.name} className="size-12 text-base" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-lg font-semibold text-gl-fg">{staff.name}</span>
            <span className="text-[13px] text-gl-muted">
              {`${ROLE_LABEL[staff.role] ?? staff.role}  ·  joined ${new Date(staff.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}`}
            </span>
          </span>
        </div>
      )}

      <Field label="Name">
        <TextInput value={name} onChange={e => setName(e.target.value)} maxLength={100} />
      </Field>

      {canSeeCode && (
        <Field label="Login code" hint={staff ? 'Change it to reset their PIN.' : 'Four digits they use to sign in.'}>
          <TextInput value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="off" />
        </Field>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Home venue</span>
        <div className="flex flex-wrap gap-2">
          {[...SITES, null].map(s => (
            <button
              key={s ?? 'none'}
              type="button"
              aria-pressed={site === s}
              onClick={() => setSite(s)}
              className={cn(
                'rounded-full border px-3.5 py-2 text-sm font-semibold',
                site === s ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
              )}
            >
              {s ?? 'No venue'}
            </button>
          ))}
        </div>
      </div>

      {roleOptions.length > 1 && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-gl-fg">Role</span>
          <div role="radiogroup" className="flex rounded-xl border border-gl-hairline bg-gl-surface p-[3px]">
            {roleOptions.map(r => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={role === r}
                onClick={() => setRole(r)}
                className={cn('flex-1 rounded-[9px] py-2 text-sm font-semibold', role === r ? 'bg-gl-fg text-gl-ink' : 'text-gl-muted')}
              >
                {ROLE_LABEL[r] ?? r}
              </button>
            ))}
          </div>
        </div>
      )}

      <h2 className="pt-2 font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-manage">Extra access</h2>
      <CheckRow
        checked={isMaintenance}
        onChange={setIsMaintenance}
        icon={<Wrench className="size-4 text-gl-green" />}
        title="Maintenance team"
        hint="Gets the maintenance requests and is told about new faults. They keep everything a normal account has."
      />
      {role !== 'manager' && role !== 'admin' && (
        <div className="flex flex-col gap-2 rounded-[14px] border border-gl-hairline bg-gl-surface p-3.5">
          <span className="flex items-center gap-2.5 text-[15px] font-semibold text-gl-fg">
            <Coins className="size-4 text-gl-green" /> Cash up
          </span>
          <span className="text-[13px] text-gl-muted">Tick the venues where they can cash up the tills. Managers can always.</span>
          <div className="flex flex-wrap gap-2 pt-1">
            {CASH_UP_VENUES.map(v => {
              const on = cashUpVenues.includes(v)
              return (
                <button
                  key={v}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCashUpVenues(cur => (on ? cur.filter(x => x !== v) : [...cur, v]))}
                  className={cn(
                    'flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold',
                    on ? 'border-transparent bg-gl-green text-gl-ink' : 'border-gl-hairline bg-gl-ink text-gl-fg'
                  )}
                >
                  {on && <Check className="size-3.5" strokeWidth={3} />}
                  {VENUE_LABEL[v]}
                </button>
              )
            })}
          </div>
        </div>
      )}
      {staff && canSetApprover && (role === 'manager' || role === 'admin') && (
        <CheckRow
          checked={approvesTimeOff}
          onChange={setApprovesTimeOff}
          icon={<CalendarCheck className="size-4 text-gl-calendar" />}
          title="Approves time off"
          hint="Approves and declines holiday requests. Other managers can still see them."
        />
      )}

      {staff && (
        <ToggleRow
          title="Account active"
          hint="Turn off when someone leaves. They can't sign in, and their history is kept."
          checked={active}
          onChange={setActive}
        />
      )}

      {error && <p className="text-[13px] text-gl-red">{error}</p>}

      <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 flex gap-2.5 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
        {staff &&
          (confirmDelete ? (
            <button type="button" onClick={remove} disabled={busy != null} className="flex-1 rounded-[14px] bg-gl-red px-4 py-[15px] text-base font-semibold text-white disabled:opacity-60">
              {busy === 'delete' ? 'Deleting…' : 'Delete for good'}
            </button>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} aria-label="Delete account" className="rounded-[14px] bg-gl-raised px-4 py-[15px] text-gl-fg">
              <Trash2 className="size-5" />
            </button>
          ))}
        {!confirmDelete && (
          <button
            type="button"
            onClick={save}
            disabled={busy != null}
            className="flex-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
          >
            {busy === 'save' ? 'Saving…' : staff ? 'Save changes' : 'Add to the team'}
          </button>
        )}
      </div>
    </div>
  )
}
