'use client'

import { useEffect, useState } from 'react'
import { Bike, Bell, Footprints, MapPin, Navigation, Phone, Flag, EyeOff, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { AuthGuard } from '@/components/layout/auth-guard'
import { NEED_ICON } from '@/components/sos/sos-flow'
import { Badge, Button, Card, ConfirmModal, EmptyState, PageHeader, SimBadge, Switch, btn } from '@/components/ui/kit'
import { acceptNearby, closeNearby, setAvailability, setTravelMode, touchLocation } from '@/lib/community'
import { directionsUrl, etaMinutes, formatDistance } from '@/lib/distance'
import { useT, type TKey } from '@/lib/i18n'
import { useDb } from '@/lib/mock-db'
import { requestLocation } from '@/lib/permissions'
import { enablePush, pushSupported } from '@/lib/push'
import { cn } from '@/lib/utils'
import type { NearbyAlert } from '@/types'

function ago(ms: number) {
  const m = Math.floor(ms / 60000)
  return m < 1 ? `${Math.max(1, Math.floor(ms / 1000))}s` : `${m} min`
}

function AlertCard({ a, onAccept }: { a: NearbyAlert; onAccept: () => void }) {
  const { t } = useT()
  const { community } = useDb()
  const Icon = NEED_ICON[a.need]
  const accepted = a.status === 'accepted'
  const closed = a.status === 'closed'
  return (
    <Card className={cn('animate-rise flex flex-col gap-4', accepted && 'border-safe/50', closed && 'opacity-70')}>
      <div className="flex items-start gap-3">
        <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-xl', accepted ? 'bg-safe text-safe-foreground' : 'bg-emergency/10 text-emergency')}>
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <div className="flex flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold">
              {t('comm.type')}: {t(`need.${a.need}` as TKey)}
            </span>
            <Badge tone={accepted ? 'safe' : closed ? 'neutral' : 'danger'}>{accepted ? t('comm.statusActive') : closed ? t('comm.statusClosed') : t('comm.newAlert')}</Badge>
          </div>
          <span className="text-sm text-muted-foreground">
            {t('comm.distance', { d: formatDistance(a.distanceKm) })} · {t('sos.eta', { min: etaMinutes(a.distanceKm, community.mode) })} · {t('comm.receivedAgo', { t: ago(Date.now() - a.createdAt) })}
          </span>
          <span className="text-sm text-muted-foreground">{t('comm.area', { area: a.area })}</span>
        </div>
      </div>
      {accepted || closed ? (
        <div className="flex flex-col gap-3 rounded-xl bg-muted p-4">
          <p className="text-sm font-bold">{t('comm.acceptedTitle')}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">{t('comm.acceptedDesc')}</p>
          <p className="flex items-center gap-2 font-mono text-sm">
            <MapPin className="size-4" aria-hidden="true" />
            {a.lat.toFixed(3)}, {a.lng.toFixed(3)}
          </p>
          <p className="text-sm">
            {t('comm.caseRef')}: <span className="font-mono font-bold">{a.caseCode}</span>
          </p>
          {accepted && (
            <div className="flex flex-wrap gap-2">
              <a href={directionsUrl(a.lat, a.lng)} target="_blank" rel="noreferrer" className={btn('primary', 'sm')}>
                <Navigation className="size-4" aria-hidden="true" />
                {t('comm.directions')}
              </a>
              <a href="tel:991" className={btn('emergency', 'sm')}>
                <Phone className="size-4" aria-hidden="true" />
                {t('comm.callPolice')}
              </a>
              <a href="tel:907" className={btn('outline', 'sm')}>
                <Phone className="size-4" aria-hidden="true" />
                {t('comm.callMedics')}
              </a>
              <Button variant="safe" size="sm" onClick={() => closeNearby(a.id)}>
                <CheckCircle2 className="size-4" aria-hidden="true" />
                {t('comm.markClosed')}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <EyeOff className="size-4" aria-hidden="true" />
            {t('comm.hidden')}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="emergency" onClick={onAccept}>
              {t('comm.accept')}
            </Button>
            <Button variant="ghost" size="sm" disabled title={t('road.flagDesc')}>
              <Flag className="size-4" aria-hidden="true" />
              {t('comm.flag')}
            </Button>
            <SimBadge kind="future" />
          </div>
        </>
      )}
    </Card>
  )
}

/** Shows whether this phone will get alerts while the app is closed, with a button to turn it on. */
function PushStatus() {
  const { t } = useT()
  const [state, setState] = useState<'on' | 'off' | 'denied' | 'ios' | 'unsupported' | null>(null)

  useEffect(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
    const standalone = window.matchMedia('(display-mode: standalone)').matches
    const next = !pushSupported()
      ? ios && !standalone
        ? 'ios'
        : 'unsupported'
      : Notification.permission === 'granted'
        ? 'on'
        : Notification.permission === 'denied'
          ? 'denied'
          : 'off'
    const id = setTimeout(() => setState(next), 0)
    return () => clearTimeout(id)
  }, [])

  // Re-save the subscription for this account (cheap; keeps it fresh after sign-in on a shared phone).
  useEffect(() => {
    if (state === 'on') enablePush()
  }, [state])

  if (!state || state === 'unsupported') return null
  return (
    <div className={cn('flex flex-col gap-2 rounded-xl p-3 text-sm', state === 'on' ? 'bg-safe/10' : 'bg-secondary text-secondary-foreground')}>
      <p className="flex items-start gap-2">
        <Bell className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {t(state === 'on' ? 'comm.pushOn' : state === 'denied' ? 'comm.pushDenied' : state === 'ios' ? 'comm.pushIos' : 'comm.pushOff')}
      </p>
      {state === 'off' && (
        <Button
          size="sm"
          variant="outline"
          className="w-fit"
          onClick={async () => {
            const r = await enablePush()
            setState(r === 'on' ? 'on' : r === 'denied' ? 'denied' : 'off')
            if (r === 'error') toast.error('Could not turn on notifications. Try again.')
          }}
        >
          {t('comm.pushEnable')}
        </Button>
      )}
    </div>
  )
}

function Community() {
  const { t } = useT()
  const db = useDb()
  const { community } = db
  const [confirm, setConfirm] = useState<NearbyAlert | null>(null)

  useEffect(() => {
    if (!community.available || db.permissions.location !== 'granted') return
    touchLocation()
    const i = setInterval(touchLocation, 30000)
    return () => clearInterval(i)
  }, [community.available, db.permissions.location])

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <PageHeader title={t('comm.title')} subtitle={t('comm.subtitle')} />
      <Card className="flex flex-col gap-5">
        <Switch
          checked={community.available}
          onChange={async (v) => {
            // Ask for notifications first, while the tap still counts as a user action.
            const push = v ? enablePush() : null
            setAvailability(v)
            if (v && db.permissions.location === 'unknown') await requestLocation()
            if (push) await push
          }}
          label={t('comm.available')}
          description={t('comm.availableDesc')}
        />
        {community.available && <PushStatus />}
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-semibold">{t('comm.mode')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['foot', 'vehicle'] as const).map((m) => (
              <label key={m} className={cn('flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 font-semibold', community.mode === m ? 'border-primary bg-secondary' : 'border-border')}>
                <input type="radio" name="mode" className="sr-only" checked={community.mode === m} onChange={() => setTravelMode(m)} />
                {m === 'foot' ? <Footprints className="size-5" aria-hidden="true" /> : <Bike className="size-5" aria-hidden="true" />}
                {t(m === 'foot' ? 'comm.foot' : 'comm.vehicle')}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <MapPin className="size-4" aria-hidden="true" />
            {community.lastUpdated ? t('comm.updated', { time: new Date(community.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }) : t('comm.never')}
          </span>
          {db.permissions.location !== 'granted' && (
            <Button variant="outline" size="sm" onClick={() => requestLocation().then((r) => r.state === 'granted' && touchLocation())}>
              {t('setup.allow')}
            </Button>
          )}
        </div>
        {db.permissions.location !== 'granted' && <p className="text-sm text-muted-foreground">{t('comm.locNeeded')}</p>}
      </Card>

      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          {t('comm.nearby')}
        </h2>
      </div>
      {!community.available ? (
        <EmptyState icon={<Bell className="size-7" />} title={t('comm.offState')} />
      ) : community.nearby.length === 0 ? (
        <EmptyState icon={<Bell className="size-7" />} title={t('comm.noAlerts')} />
      ) : (
        <ul className="flex flex-col gap-3" aria-live="polite">
          {community.nearby.map((a) => (
            <li key={a.id}>
              <AlertCard a={a} onAccept={() => setConfirm(a)} />
            </li>
          ))}
        </ul>
      )}
      <ConfirmModal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => confirm && acceptNearby(confirm.id).catch((e) => toast.error(e instanceof Error ? e.message : String(e)))}
        title={t('comm.acceptTitle')}
        description={t('comm.acceptDesc')}
        confirmLabel={t('comm.accept')}
        variant="emergency"
      />
    </div>
  )
}

export default function Page() {
  return (
    <AuthGuard>
      <Community />
    </AuthGuard>
  )
}
