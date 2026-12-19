'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronRight, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ROLE_LABEL } from '@/lib/v2/format'
import { LOGIN_LABEL, type AccountRow, type LoginKind } from '@/lib/v2/accounts-shared'
import { initials, SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Field, TextInput } from '@/components/v2/ui/form'

/** Avatar + role pill tones (Figma 152:848–152:896) */
const ROLE_TONE: Record<string, { avatar: string; pill: string }> = {
  admin: { avatar: 'bg-gl-yellow/[0.18] text-gl-yellow', pill: 'bg-gl-yellow/[0.14] text-gl-yellow' },
  manager: { avatar: 'bg-gl-you/[0.18] text-gl-you', pill: 'bg-gl-you/[0.14] text-gl-you' },
  staff: { avatar: 'bg-garrison-cyan/[0.18] text-garrison-cyan', pill: 'bg-gl-muted/[0.14] text-gl-muted' },
  maintenance: { avatar: 'bg-gl-amber/[0.18] text-gl-amber', pill: 'bg-gl-muted/[0.14] text-gl-muted' },
}

const LOGIN_TONE: Record<LoginKind, string> = {
  management: 'bg-garrison-cyan/[0.14] text-garrison-cyan',
  invited: 'bg-gl-amber/[0.14] text-gl-amber',
  email: 'bg-gl-amber/[0.14] text-gl-amber',
  code: 'bg-gl-subtle/[0.14] text-gl-subtle',
}

const Pill = ({ className, children }: { className: string; children: string }) => (
  <span className={cn('rounded-full px-2 py-1 text-[11px] font-semibold', className)}>{children}</span>
)

export function AccountsList({ accounts }: { accounts: AccountRow[] }) {
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return accounts
    return accounts.filter(a => [a.name, a.site, a.email, ROLE_LABEL[a.role]].some(v => v?.toLowerCase().includes(q)))
  }, [accounts, query])
  const open = accounts.find(a => a.id === openId) ?? null

  return (
    <>
      <label className="flex items-center gap-2.5 rounded-xl border border-gl-hairline bg-gl-surface px-3.5 py-3">
        <Search className="size-[18px] text-gl-subtle" />
        <span className="sr-only">Search accounts</span>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search accounts"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-gl-fg placeholder:text-gl-subtle focus:outline-none"
        />
      </label>

      <section>
        <SectionLabel className="text-gl-you">Accounts</SectionLabel>
        <Surface>
          {shown.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-gl-muted">No accounts match.</p>
          ) : (
            <ul className="divide-y divide-gl-hairline">
              {shown.map(a => {
                const tone = ROLE_TONE[a.role] ?? ROLE_TONE.staff
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => setOpenId(a.id)}
                      className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-white/[0.03]"
                    >
                      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-bold', tone.avatar)}>
                        {initials(a.name)}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-gl-fg">{a.name}</span>
                        <span className="text-[13px] text-gl-muted">{a.site ?? 'All venues'}</span>
                        <span className="flex flex-wrap gap-1">
                          <Pill className={tone.pill}>{ROLE_LABEL[a.role] ?? a.role}</Pill>
                          {a.isMaintenance && a.role !== 'maintenance' && <Pill className="bg-gl-amber/[0.14] text-gl-amber">Maintenance</Pill>}
                          <Pill className={LOGIN_TONE[a.login]}>{LOGIN_LABEL[a.login]}</Pill>
                        </span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Surface>
      </section>

      <AccountSheet account={open} onClose={() => setOpenId(null)} />
    </>
  )
}

function AccountSheet({ account, onClose }: { account: AccountRow | null; onClose: () => void }) {
  return (
    <Sheet open={!!account} onClose={onClose} title={account?.name ?? ''}>
      {account && <AccountEditor key={account.id} account={account} />}
    </Sheet>
  )
}

function AccountEditor({ account }: { account: AccountRow }) {
  const router = useRouter()
  const [email, setEmail] = useState(account.email ?? '')
  const [busy, setBusy] = useState<null | 'save' | 'send'>(null)
  const [confirmSend, setConfirmSend] = useState(false)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const eligible = account.role === 'manager' || account.role === 'admin'
  const dirty = email.trim().toLowerCase() !== (account.email ?? '')

  async function call(method: 'PUT' | 'POST', body: object) {
    const res = await fetch('/api/admin/accounts', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error ?? 'Something went wrong')
    return data
  }

  async function save() {
    setBusy('save')
    setMessage(null)
    try {
      await call('PUT', { userId: account.id, email: email.trim() })
      setMessage({ tone: 'ok', text: email.trim() ? 'Email saved. Send the invite when you are ready.' : 'Email removed. They use their 4 digit code.' })
      router.refresh()
    } catch (e) {
      setMessage({ tone: 'error', text: (e as Error).message })
    } finally {
      setBusy(null)
    }
  }

  async function send() {
    setBusy('send')
    setMessage(null)
    try {
      const data = await call('POST', { userId: account.id })
      setConfirmSend(false)
      setMessage({ tone: 'ok', text: data.sent === 'reset' ? `Reset link sent to ${account.email}.` : `Invite sent to ${account.email}.` })
      router.refresh()
    } catch (e) {
      setMessage({ tone: 'error', text: (e as Error).message })
    } finally {
      setBusy(null)
    }
  }

  const sendLabel = account.login === 'management' ? 'Send password reset' : account.login === 'invited' ? 'Send invite again' : 'Send invite'

  return (
    <div className="flex flex-col gap-4 pb-2">
      <p className="text-sm text-gl-muted">
        {[ROLE_LABEL[account.role], account.site ?? 'All venues', LOGIN_LABEL[account.login]].join('  ·  ')}
        {account.lastLoginAt && `  ·  last in ${new Date(account.lastLoginAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`}
      </p>

      {eligible ? (
        <>
          <Field label="Email for management login" hint="Only admins and the portal can see this.">
            <TextInput type="email" autoComplete="off" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" />
          </Field>
          {account.login !== 'code' && dirty && (
            <p className="rounded-xl bg-gl-amber/[0.1] px-3 py-2.5 text-[13px] text-gl-amber">
              Changing the email removes their current login. You will need to send a new invite.
            </p>
          )}
          <button
            type="button"
            onClick={save}
            disabled={!dirty || busy !== null}
            className="rounded-[14px] bg-gl-raised px-4 py-3.5 text-base font-semibold text-gl-fg transition-colors hover:bg-white/15 disabled:opacity-50"
          >
            {busy === 'save' ? 'Saving…' : 'Save email'}
          </button>

          {account.email && !dirty && (
            confirmSend ? (
              <div className="flex flex-col gap-2 rounded-[14px] bg-gl-raised p-3.5">
                <p className="text-sm text-gl-fg">Email {account.email} a link to {account.login === 'management' ? 'reset their password' : 'set a password'}?</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setConfirmSend(false)} className="rounded-xl bg-gl-surface px-3 py-3 text-sm font-semibold text-gl-fg">
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={send}
                    disabled={busy !== null}
                    className="rounded-xl bg-gl-yellow px-3 py-3 text-sm font-semibold text-gl-ink disabled:opacity-60"
                  >
                    {busy === 'send' ? 'Sending…' : 'Send'}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmSend(true)}
                className="rounded-[14px] bg-gl-yellow px-4 py-3.5 text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95"
              >
                {sendLabel}
              </button>
            )
          )}
        </>
      ) : (
        <p className="rounded-xl bg-gl-muted/[0.1] px-3 py-2.5 text-[13px] text-gl-muted">
          Staff and maintenance accounts sign in with their 4 digit code. Make them a manager first to give them a management login.
        </p>
      )}

      {message && (
        <p role="status" className={cn('text-[13px]', message.tone === 'ok' ? 'text-gl-green' : 'text-gl-red')}>
          {message.text}
        </p>
      )}
    </div>
  )
}
