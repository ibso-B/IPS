'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Building2, Check, Copy, HeartHandshake, Loader2, MapPin, Mic, Phone, Scale, Home, ShieldAlert, Stethoscope, Users } from 'lucide-react'
import { toast } from 'sonner'
import { SosButton } from './sos-button'
import { SoundTrigger } from './sound-trigger'
import { Badge, Button, Card, ConfirmModal, LinkButton, SimBadge, btn } from '@/components/ui/kit'
import { closeAlert, createAlert, MAX_RADIUS_M, notifiedFor, radiusAt, simulateAccept, WAVE_MS } from '@/lib/alerts'
import { etaMinutes } from '@/lib/distance'
import { useT, type TKey } from '@/lib/i18n'
import { useDb } from '@/lib/mock-db'
import { getRawPosition, startTracking, stopTracking, useTracking } from '@/lib/tracking'
import { startRecording, stopActiveRecording, useRecorder } from '@/lib/recordings'
import { cn } from '@/lib/utils'
import { announce } from '@/lib/a11y'
import type { AlertCase, NeedType } from '@/types'

type Phase = 'idle' | 'countdown' | 'audience' | 'sending' | 'created'
const COUNTDOWN = 5
const AUTO_SEND = 10

export const NEED_ICON: Record<NeedType, typeof ShieldAlert> = { emergency: ShieldAlert, medical: Stethoscope, legal: Scale, shelter: Home }

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(i)
  }, [ms])
  return now
}

function Countdown({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { t } = useT()
  const [n, setN] = useState(COUNTDOWN)
  useEffect(() => {
    if (n <= 0) return onDone()
    const i = setTimeout(() => setN((x) => x - 1), 1000)
    return () => clearTimeout(i)
  }, [n, onDone])
  return (
    <Card className="mx-auto flex w-full max-w-md flex-col items-center gap-6 py-10 text-center">
      <p className="text-lg font-bold">{t('sos.countTitle')}</p>
      <div className="relative flex size-40 items-center justify-center" role="timer" aria-live="assertive">
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="45" fill="none" stroke="var(--muted)" strokeWidth="8" />
          <circle cx="50" cy="50" r="45" fill="none" stroke="var(--emergency)" strokeWidth="8" strokeLinecap="round" strokeDasharray={283} strokeDashoffset={283 * (1 - n / COUNTDOWN)} className="transition-all duration-1000 ease-linear" />
        </svg>
        <span className="text-6xl font-extrabold text-emergency">{n}</span>
      </div>
      <p className="text-muted-foreground">{t('sos.countDesc')}</p>
      <Button size="lg" variant="outline" className="w-full border-2 border-foreground" onClick={onCancel} autoFocus>
        {t('sos.cancel')}
      </Button>
    </Card>
  )
}

function Audience({ onSend, onCancel }: { onSend: (need: NeedType, a: AlertCase['audience']) => void; onCancel: () => void }) {
  const { t } = useT()
  const db = useDb()
  const [aud, setAud] = useState({ police: true, trusted: db.contacts.length > 0, community: true })
  const [need, setNeed] = useState<NeedType>('emergency')
  const [left, setLeft] = useState(AUTO_SEND)
  const none = !aud.police && !aud.trusted && !aud.community
  const send = useRef(() => {})
  send.current = () => !none && onSend(need, aud)
  useEffect(() => {
    if (left <= 0) {
      send.current()
      return
    }
    const i = setTimeout(() => setLeft((x) => x - 1), 1000)
    return () => clearTimeout(i)
  }, [left])

  const rows: { k: keyof typeof aud; icon: typeof Users; title: string; desc: string; disabled?: boolean }[] = [
    { k: 'police', icon: Building2, title: t('sos.police'), desc: t('sos.policeDesc') },
    { k: 'trusted', icon: Users, title: t('sos.trusted'), desc: db.contacts.length ? db.contacts.map((c) => c.name).join(', ') : t('sos.trustedNone'), disabled: db.contacts.length === 0 },
    { k: 'community', icon: HeartHandshake, title: t('sos.community'), desc: t('sos.communityDesc') },
  ]
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-extrabold">{t('sos.audTitle')}</h1>
        <p className="text-muted-foreground">{t('sos.audDesc')}</p>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">{t('sos.audTitle')}</legend>
        {rows.map((r) => (
          <label key={r.k} className={cn('flex items-center gap-4 rounded-2xl border-2 bg-card p-4', aud[r.k] ? 'border-primary' : 'border-border', r.disabled && 'opacity-60')}>
            <input type="checkbox" className="size-6 shrink-0 accent-[var(--primary)]" checked={aud[r.k]} disabled={r.disabled} onChange={(e) => setAud({ ...aud, [r.k]: e.target.checked })} />
            <r.icon className="size-6 shrink-0 text-primary" aria-hidden="true" />
            <span className="flex flex-col">
              <span className="font-bold">{r.title}</span>
              <span className="text-sm text-muted-foreground">{r.desc}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-bold">{t('sos.need')}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(NEED_ICON) as NeedType[]).map((n) => {
            const I = NEED_ICON[n]
            return (
              <label key={n} className={cn('flex min-h-14 cursor-pointer items-center gap-2 rounded-xl border-2 bg-card px-3 font-semibold', need === n ? 'border-primary bg-secondary' : 'border-border')}>
                <input type="radio" name="need" className="sr-only" checked={need === n} onChange={() => setNeed(n)} />
                <I className="size-5 text-primary" aria-hidden="true" />
                {t(`need.${n}` as TKey)}
              </label>
            )
          })}
        </div>
      </fieldset>
      {none ? (
        <p role="alert" className="font-semibold text-emergency">
          {t('sos.noneSelected')}
        </p>
      ) : (
        <p className="text-sm font-semibold text-muted-foreground" aria-live="polite">
          {t('sos.autoSend', { s: left })}
        </p>
      )}
      <Button size="lg" variant="emergency" disabled={none} onClick={() => send.current()}>
        {t('sos.send')}
      </Button>
      <Button variant="outline" onClick={onCancel}>
        {t('sos.cancel')}
      </Button>
    </div>
  )
}

function Created({ code, onNext }: { code: string; onNext: () => void }) {
  const { t } = useT()
  return (
    <Card className="mx-auto flex w-full max-w-md flex-col items-center gap-4 py-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-safe text-safe-foreground">
        <Check className="size-7" aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-extrabold">{t('sos.created')}</h1>
      <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">{t('sos.caseCode')}</p>
      <CodeChip code={code} big />
      <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">{t('sos.caseCodeDesc')}</p>
      <Button size="lg" className="w-full" onClick={onNext} autoFocus>
        {t('sos.viewProgress')}
      </Button>
    </Card>
  )
}

export function CodeChip({ code, big }: { code: string; big?: boolean }) {
  const { t } = useT()
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard?.writeText(code).then(() => toast.success(t('common.copied')))}
      className={cn('inline-flex items-center gap-2 rounded-xl border border-dashed border-primary bg-secondary px-4 font-mono font-bold text-secondary-foreground', big ? 'min-h-14 text-3xl tracking-widest' : 'min-h-9 text-sm')}
      aria-label={`${t('case.copyCode')}: ${code}`}
    >
      {code}
      <Copy className={big ? 'size-5' : 'size-3.5'} aria-hidden="true" />
    </button>
  )
}

/** Free, works on any phone: opens the SMS app with a ready message, and a one-tap police call. */
function NotifyOutside({ c }: { c: AlertCase }) {
  const { t } = useT()
  const db = useDb()
  const track = useTracking()
  const phones = db.contacts.map((x) => x.phone.replace(/[^\d+]/g, '')).filter(Boolean)
  const pos = getRawPosition() ?? track.position
  const link = pos ? `https://maps.google.com/?q=${pos.lat.toFixed(5)},${pos.lng.toFixed(5)}` : '-'
  const body = encodeURIComponent(t('sos.smsBody', { link, code: c.code }))
  // iPhone uses "&body=", Android uses "?body=".
  const ios = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent)
  const smsHref = `sms:${phones.join(',')}${ios ? '&' : '?'}body=${body}`
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="font-bold">{t('sos.notifyNow')}</h2>
      {c.audience.trusted && phones.length > 0 && (
        <a href={smsHref} className={btn('primary')}>
          <Users className="size-5" aria-hidden="true" />
          {t('sos.smsContacts')}
        </a>
      )}
      <a href="tel:991" className={btn('outline')}>
        <Phone className="size-5" aria-hidden="true" />
        {t('sos.callPolice')}
      </a>
    </Card>
  )
}

function Progress({ c }: { c: AlertCase }) {
  const { t } = useT()
  const db = useDb()
  const now = useNow(500)
  const track = useTracking()
  const rec = useRecorder()
  const [endOpen, setEndOpen] = useState(false)
  const elapsed = now - c.createdAt
  const { wave, radius } = radiusAt(elapsed)
  const maxed = radius >= MAX_RADIUS_M
  const nextIn = Math.ceil((WAVE_MS - (elapsed % WAVE_MS)) / 1000)
  const accepted = c.helpers.length > 0
  const notified = c.audience.community ? notifiedFor(radius) : 0
  const ringScale = Math.max(0.12, Math.sqrt(radius / MAX_RADIUS_M))
  const reduce = db.settings.reduceMotion

  useEffect(() => {
    if (c.audience.community && db.permissions.location === 'granted') startTracking()
  }, [c.audience.community, db.permissions.location])

  const firstHelper = c.helpers[0]?.name
  useEffect(() => {
    if (firstHelper) announce(`${t('sos.helpComing')}. ${t('sos.accepted', { name: firstHelper })}`, 'assertive')
  }, [firstHelper, t])

  const delivery = [
    { k: 'police' as const, label: t('sos.police') },
    { k: 'trusted' as const, label: `${t('sos.trusted')} (${db.contacts.length})` },
    { k: 'community' as const, label: t('sos.community') },
  ]
  const sent = elapsed > 2500

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold">{accepted ? t('sos.helpComing') : t('sos.progTitle')}</h1>
            <SimBadge />
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {t('sos.caseCode')}: <CodeChip code={c.code} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card className="flex flex-col items-center gap-5 overflow-hidden">
          <div className="relative flex aspect-square w-full max-w-sm items-center justify-center" aria-hidden="true">
            {[1, 0.75, 0.5, 0.25].map((r) => (
              <span key={r} className="absolute rounded-full border border-dashed border-input" style={{ width: `${r * 100}%`, height: `${r * 100}%` }} />
            ))}
            <span className={cn('absolute rounded-full transition-all duration-700', accepted ? 'bg-safe/20' : 'bg-emergency/15')} style={{ width: `${ringScale * 100}%`, height: `${ringScale * 100}%` }} />
            {!reduce && !accepted && <span className="animate-wave absolute rounded-full bg-emergency/25" style={{ width: `${ringScale * 100}%`, height: `${ringScale * 100}%` }} />}
            {c.helpers.map((h, i) => (
              <span key={h.name} className="absolute flex size-9 items-center justify-center rounded-full bg-safe text-xs font-bold text-safe-foreground shadow-md ring-4 ring-card" style={{ transform: `rotate(${i * 120 + 30}deg) translateY(-${Math.min(45, h.distanceKm * 22)}%) rotate(-${i * 120 + 30}deg)`, top: `${50 - Math.min(40, h.distanceKm * 20)}%` }}>
                {h.name[0]}
              </span>
            ))}
            <span className={cn('relative flex size-12 items-center justify-center rounded-full shadow-lg ring-4 ring-card', accepted ? 'bg-safe text-safe-foreground' : 'bg-emergency text-emergency-foreground')}>
              <MapPin className="size-6" />
            </span>
          </div>
          <dl className="grid w-full grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-muted p-3">
              <dt className="text-xs font-bold text-muted-foreground">{t('sos.radius')}</dt>
              <dd className="text-lg font-extrabold">{radius >= 1000 ? `${(radius / 1000).toFixed(1)} km` : `${radius} m`}</dd>
            </div>
            <div className="rounded-xl bg-muted p-3">
              <dt className="text-xs font-bold text-muted-foreground">{t('sos.wave', { n: '' }).trim()}</dt>
              <dd className="text-lg font-extrabold">{wave}</dd>
            </div>
            <div className="rounded-xl bg-muted p-3">
              <dt className="text-xs font-bold text-muted-foreground">{t('sos.notified', { n: '' }).trim()}</dt>
              <dd className="text-lg font-extrabold">{notified}</dd>
            </div>
          </dl>
          <p className="text-sm font-semibold text-muted-foreground" aria-live="polite">
            {accepted ? t('sos.accepters', { n: c.helpers.length }) : maxed ? t('sos.maxRadius') : `${t('sos.searching')} · ${t('sos.nextWave', { s: nextIn })}`}
          </p>
        </Card>

        <div className="flex flex-col gap-4">
          {accepted ? (
            <Card className="flex flex-col gap-3 border-safe/40">
              {c.helpers.map((h) => (
                <div key={h.name} className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-full bg-safe font-bold text-safe-foreground">{h.name[0]}</span>
                  <div className="flex flex-1 flex-col">
                    <span className="font-bold">{t('sos.accepted', { name: h.name })}</span>
                    <span className="text-sm text-muted-foreground">
                      {t('sos.eta', { min: etaMinutes(h.distanceKm, h.mode) })} · {t(h.mode === 'foot' ? 'comm.foot' : 'comm.vehicle')}
                    </span>
                  </div>
                </div>
              ))}
              <p className="text-xs text-muted-foreground">{t('sos.etaNote')}</p>
            </Card>
          ) : (
            <Card className="flex items-center gap-3">
              <Loader2 className={cn('size-5 text-primary', !reduce && 'animate-spin')} aria-hidden="true" />
              <span className="font-semibold">{t('sos.searching')}</span>
            </Card>
          )}
          <NotifyOutside c={c} />
          <Button variant="secondary" onClick={() => simulateAccept(c.code)}>
            {t('sos.simulateAccept')}
          </Button>

          <Card className="flex flex-col gap-2">
            <h2 className="font-bold">{t('sos.delivery')}</h2>
            <ul className="flex flex-col gap-2">
              {delivery.map((d) => (
                <li key={d.k} className="flex items-center justify-between gap-2 text-sm">
                  <span>{d.label}</span>
                  <Badge tone={!c.audience[d.k] ? 'neutral' : sent ? 'safe' : 'brand'}>{!c.audience[d.k] ? t('sos.notSelected') : sent ? t('sos.sent') : t('sos.queued')}</Badge>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold">{t('sos.tracking')}</h2>
              <Badge tone={track.active ? 'safe' : 'neutral'}>{track.active ? t('common.on') : t('common.off')}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {track.error === 'denied' || track.error === 'unsupported'
                ? t('sos.trackDenied')
                : track.position
                  ? t('sos.approx', { lat: track.position.lat.toFixed(3), lng: track.position.lng.toFixed(3) })
                  : track.active
                    ? t('sos.trackingOn')
                    : t('sos.trackingOff')}
            </p>
            <Button variant="outline" size="sm" className="self-start" onClick={() => (track.active ? stopTracking() : startTracking())}>
              <MapPin className="size-4" aria-hidden="true" />
              {track.active ? t('sos.trackStop') : t('sos.trackStart')}
            </Button>
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="font-bold">{t('rec.title')}</h2>
            {rec.status === 'recording' && rec.caseCode === c.code ? (
              <Button variant="emergency" onClick={() => stopActiveRecording().then(() => toast.success(t('rec.saved', { code: c.code })))}>
                <span className="size-2.5 animate-pulse rounded-full bg-emergency-foreground" aria-hidden="true" />
                {t('rec.stop')}
              </Button>
            ) : rec.status === 'uploading' ? (
              <p className="flex items-center gap-2 text-sm">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                {t('rec.uploading')}
              </p>
            ) : (
              <LinkButton href={`/record?case=${c.code}`} variant="outline" size="sm" className="self-start">
                <Mic className="size-4" aria-hidden="true" />
                {t('sos.record')}
              </LinkButton>
            )}
          </Card>
        </div>
      </div>

      <Button size="lg" variant="safe" onClick={() => setEndOpen(true)}>
        {t('sos.imSafe')}
      </Button>
      <ConfirmModal
        open={endOpen}
        onClose={() => setEndOpen(false)}
        onConfirm={() => {
          closeAlert(c.code)
            .then(() => {
              toast.success(t('sos.ended'))
              announce(t('sos.ended'))
            })
            .catch((e) => toast.error(e instanceof Error ? e.message : String(e)))
        }}
        title={t('sos.endTitle')}
        description={t('sos.endDesc')}
        confirmLabel={t('sos.imSafe')}
        variant="safe"
      />
    </div>
  )
}

function Ended({ code }: { code: string }) {
  const { t } = useT()
  return (
    <Card className="mx-auto flex w-full max-w-md flex-col items-center gap-4 py-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-safe text-safe-foreground">
        <Check className="size-7" aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-extrabold">{t('sos.endedTitle')}</h1>
      <p className="leading-relaxed text-muted-foreground">{t('sos.endedDesc')}</p>
      <CodeChip code={code} />
      <div className="flex w-full flex-col gap-2">
        <LinkButton href={`/cases/${code}`}>{t('sos.viewCase')}</LinkButton>
        <LinkButton href="/dashboard" variant="outline">
          {t('sos.newAlert')}
        </LinkButton>
      </div>
    </Card>
  )
}

export function SosFlow() {
  const { t } = useT()
  const db = useDb()
  const router = useRouter()
  const params = useSearchParams()
  const [phase, setPhase] = useState<Phase>('idle')
  const [code, setCode] = useState<string | null>(null)
  const [endedCode, setEndedCode] = useState<string | null>(null)
  const active = db.cases.find((c) => c.status === 'active' && c.ownedByMe)
  const prevActive = useRef<string | null>(null)
  const sending = useRef(false)

  useEffect(() => {
    if (params.get('start') === '1' && !active) {
      setPhase('countdown')
      router.replace('/sos')
    }
  }, [params, active, router])

  useEffect(() => {
    if (prevActive.current && !active) setEndedCode(prevActive.current)
    prevActive.current = active?.code ?? null
  }, [active])

  useEffect(() => {
    if (phase === 'countdown') announce(`${t('sos.countTitle')} ${COUNTDOWN}. ${t('sos.countDesc')}`, 'assertive')
    if (phase === 'audience') announce(t('sos.audTitle'))
    if (phase === 'created') announce(t('sos.created'), 'assertive')
  }, [phase, t])

  const begin = useCallback(() => {
    setEndedCode(null)
    setPhase('countdown')
  }, [])
  const cancel = useCallback(() => {
    setPhase('idle')
    toast(t('sos.cancelled'))
    announce(t('sos.cancelled'))
  }, [t])
  const toAudience = useCallback(() => setPhase('audience'), [])

  if (phase === 'countdown') return <Countdown onDone={toAudience} onCancel={cancel} />
  if (phase === 'sending')
    return (
      <Card className="mx-auto flex w-full max-w-md flex-col items-center gap-4 py-10 text-center">
        <Loader2 className="size-10 animate-spin text-primary" aria-hidden="true" />
        <p className="font-bold">{t('sos.searching')}</p>
      </Card>
    )
  if (phase === 'audience')
    return (
      <Audience
        onCancel={cancel}
        onSend={(need, audience) => {
          if (sending.current) return
          sending.current = true
          setPhase('sending')
          createAlert({ need, audience, region: 'Addis Ababa' })
            .then((c) => {
              setCode(c)
              setPhase('created')
            })
            .catch((e) => {
              toast.error(e instanceof Error ? e.message : String(e))
              setPhase('idle')
            })
            .finally(() => {
              sending.current = false
            })
        }}
      />
    )
  if (phase === 'created' && code) return <Created code={code} onNext={() => setPhase('idle')} />
  if (active) return <Progress c={active} />
  if (endedCode) return <Ended code={endedCode} />

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-1 text-center">
        <h1 className="text-2xl font-extrabold md:text-3xl">{t('sos.title')}</h1>
        <p className="text-muted-foreground">{t('dash.sosHint')}</p>
      </div>
      <Card className="py-10">
        <SosButton onActivate={begin} />
      </Card>
      <SoundTrigger onTrigger={begin} />
      <p className="text-center text-sm font-semibold">
        {t('app.emergencyNumbers')}{' '}
        <Link href="tel:991" className="text-primary underline">
          991
        </Link>
      </p>
    </div>
  )
}
