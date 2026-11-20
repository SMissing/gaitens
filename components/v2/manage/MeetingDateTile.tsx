export function MeetingDateTile({ iso }: { iso: string }) {
  const d = new Date(iso)
  return (
    <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border border-gl-hairline bg-gl-raised">
      <span className="font-display text-[9px] font-bold uppercase tracking-[0.1em] text-gl-subtle">
        {d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'Europe/London' })}
      </span>
      <span className="font-display text-xl font-black leading-6 text-gl-fg">
        {d.toLocaleDateString('en-GB', { day: 'numeric', timeZone: 'Europe/London' })}
      </span>
    </span>
  )
}

export function meetingWhen(iso: string, durationMinutes: number | null, location: string | null) {
  const t = new Date(iso).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', timeZone: 'Europe/London' }).replace(':00', '')
  return [t, location, durationMinutes ? `${durationMinutes} min` : null].filter(Boolean).join('  ·  ')
}
