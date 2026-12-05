'use client'

import { useEffect, useMemo, useState } from 'react'
import { Info, Loader2, LogOut, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { TrendChart } from '@/components/charts/trend-chart'
import { Badge, Button, Card, Field, PageHeader, SimBadge } from '@/components/ui/kit'
import { partnerLogin, partnerLogout } from '@/lib/auth'
import { useT, type TKey } from '@/lib/i18n'
import { useDb } from '@/lib/mock-db'
import { supabase } from '@/lib/supabase'
import type { NeedType } from '@/types'

const REGIONS = ['Addis Ababa', 'Oromia', 'Amhara', 'Sidama', 'Tigray']
const NEEDS: NeedType[] = ['emergency', 'medical', 'legal', 'shelter']
const DAY = 86_400_000
const TREND_DAYS = 14

function seededRandom(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

function pickWeighted<T>(items: T[], weights: number[], r: number) {
  const total = weights.reduce((a, b) => a + b, 0)
  let acc = 0
  for (let i = 0; i < items.length; i++) {
    acc += weights[i] / total
    if (r < acc) return items[i]
  }
  return items[items.length - 1]
}

const HOUR_BLOCKS = [0, 6, 12, 18]

function buildSeed() {
  const rand = seededRandom(2026)
  const startOfToday = new Date().setHours(0, 0, 0, 0)
  return Array.from({ length: 140 }, (_, i) => {
    const day = Math.floor(rand() * TREND_DAYS)
    const hour = pickWeighted(HOUR_BLOCKS, [22, 14, 24, 40], rand()) + Math.floor(rand() * 6)
    const vehicleNearby = rand() < 0.35
    return {
      region: pickWeighted(REGIONS, [40, 22, 18, 12, 8], rand()),
      need: pickWeighted(NEEDS, [46, 24, 14, 16], rand()),
      hour,
      accepted: rand() < 0.78,
      minutes: Math.round((vehicleNearby ? 3 : 6) + rand() * (vehicleNearby ? 7 : 14)),
      at: startOfToday - day * DAY + hour * 3_600_000 + i,
    }
  }).sort((a, b) => b.at - a.at)
}

const SEED = buildSeed()

function Login() {
  const { t } = useT()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(false)
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-4">
      <PageHeader title={t('partner.loginTitle')} subtitle={t('partner.loginSubtitle')} />
      <Card className="p-6">
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault()
            setBusy(true)
            const ok = await partnerLogin(email, pw)
            setBusy(false)
            setErr(!ok)
            if (ok) toast.success(t('partner.welcome'))
          }}
        >
          <p className="flex items-start gap-2 rounded-xl bg-secondary p-3 text-sm text-secondary-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {t('partner.demo')}
          </p>
          {err && <p role="alert" className="rounded-xl bg-emergency/10 p-3 text-sm font-semibold text-emergency">{t('partner.invalid')}</p>}
          <Field label={t('partner.email')} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field label={t('auth.password')} type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          <Button type="submit" size="lg" disabled={busy}>
            {busy && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
            {t('auth.signIn')}
          </Button>
        </form>
      </Card>
    </div>
  )
}

function Bars({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <ul className="flex flex-col gap-2">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-2 text-sm">
          <span className="truncate">{d.label}</span>
          <span className="h-3 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-primary" style={{ width: `${(d.value / max) * 100}%` }} />
          </span>
          <span className="text-right font-bold tabular-nums">{d.value}</span>
        </li>
      ))}
    </ul>
  )
}

type Row = (typeof SEED)[number]

/** Real alerts from Supabase (anonymised by the partner_rows() function; partners only). */
function useLiveRows() {
  const [live, setLive] = useState<Row[]>([])
  useEffect(() => {
    let cancelled = false
    const load = () =>
      supabase.rpc('partner_rows').then(({ data }) => {
        if (cancelled || !data) return
        setLive(
          (data as { region: string; need: string; created_at: string; accepted: boolean; minutes: number | null }[]).map((r) => ({
            region: r.region,
            need: (NEEDS.includes(r.need as NeedType) ? r.need : 'emergency') as NeedType,
            hour: new Date(r.created_at).getHours(),
            accepted: r.accepted,
            minutes: r.minutes ?? 0,
            at: Date.parse(r.created_at),
          })),
        )
      })
    load()
    const i = setInterval(load, 15000)
    return () => {
      cancelled = true
      clearInterval(i)
    }
  }, [])
  return live
}

function Dashboard() {
  const { t, lang } = useT()
  const live = useLiveRows()
  const [region, setRegion] = useState('')
  // Live rows first, then the sample history (marked "demo" on the page).
  const rows = useMemo(() => [...live, ...SEED].filter((r) => !region || r.region === region), [live, region])
  const acc = rows.filter((r) => r.accepted)
  const avg = acc.length ? Math.round(acc.reduce((s, r) => s + r.minutes, 0) / acc.length) : 0
  const stats = [
    { l: t('partner.total'), v: rows.length },
    { l: t('partner.accepted'), v: acc.length },
    { l: t('partner.avg'), v: `${avg} min` },
    { l: t('partner.rate'), v: `${rows.length ? Math.round((acc.length / rows.length) * 100) : 0}%` },
  ]
  const blocks = ['00–06', '06–12', '12–18', '18–24'].map((label, i) => ({ label, value: rows.filter((r) => Math.floor(r.hour / 6) === i).length }))
  const startOfToday = new Date().setHours(0, 0, 0, 0)
  const trend = Array.from({ length: TREND_DAYS }, (_, i) => {
    const dayStart = startOfToday - (TREND_DAYS - 1 - i) * DAY
    const inDay = rows.filter((r) => r.at >= dayStart && r.at < dayStart + DAY)
    const accepted = inDay.filter((r) => r.accepted).length
    return {
      label: new Date(dayStart).toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'am' ? 'am-ET' : 'om-ET', { day: 'numeric', month: 'short' }),
      accepted,
      unaccepted: inDay.length - accepted,
    }
  })

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('partner.title')} subtitle={t('partner.disclaimer')}>
        <SimBadge kind="demo" />
        <Button variant="outline" size="sm" onClick={partnerLogout}>
          <LogOut className="size-4" aria-hidden="true" />
          {t('nav.logout')}
        </Button>
      </PageHeader>
      <p className="flex items-start gap-2 rounded-xl bg-safe/10 p-3 text-sm text-safe">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {t('partner.privacy')}
      </p>
      <label className="flex w-fit flex-col gap-1 text-sm font-semibold">
        {t('partner.region')}
        <select value={region} onChange={(e) => setRegion(e.target.value)} className="min-h-11 rounded-xl border border-input bg-card px-3 font-normal">
          <option value="">{t('partner.allRegions')}</option>
          {REGIONS.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.l} className="flex flex-col gap-1">
            <span className="text-sm text-muted-foreground">{s.l}</span>
            <span className="text-3xl font-extrabold tabular-nums">{s.v}</span>
          </Card>
        ))}
      </div>
      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold">{t('partner.trend')}</h2>
          <ul className="flex items-center gap-4 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-sm bg-primary" aria-hidden="true" />
              {t('partner.outAccepted')}
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-sm bg-accent" aria-hidden="true" />
              {t('partner.outCancelled')}
            </li>
          </ul>
        </div>
        <TrendChart data={trend} acceptedLabel={t('partner.outAccepted')} unacceptedLabel={t('partner.outCancelled')} />
      </Card>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col gap-3">
          <h2 className="font-bold">{t('partner.byRegion')}</h2>
          <Bars data={REGIONS.map((r) => ({ label: r, value: rows.filter((x) => x.region === r).length }))} />
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="font-bold">{t('partner.byNeed')}</h2>
          <Bars data={NEEDS.map((n) => ({ label: t(`need.${n}` as TKey), value: rows.filter((x) => x.need === n).length }))} />
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="font-bold">{t('partner.byTime')}</h2>
          <Bars data={blocks} />
        </Card>
      </div>
      <Card className="flex flex-col gap-3 overflow-x-auto">
        <h2 className="font-bold">{t('partner.recent')}</h2>
        <table className="w-full min-w-lg text-left text-sm">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-2 font-semibold">{t('partner.time')}</th>
              <th className="py-2 font-semibold">{t('partner.region')}</th>
              <th className="py-2 font-semibold">{t('case.need')}</th>
              <th className="py-2 font-semibold">{t('partner.outcome')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.slice(0, 10).map((r, i) => (
              <tr key={i}>
                <td className="py-2">{new Date(r.at).toLocaleDateString()}</td>
                <td className="py-2">{r.region}</td>
                <td className="py-2">{t(`need.${r.need}` as TKey)}</td>
                <td className="py-2"><Badge tone={r.accepted ? 'safe' : 'neutral'}>{r.accepted ? t('partner.outAccepted') : t('partner.outCancelled')}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

export default function PartnerPage() {
  const db = useDb()
  if (!db.hydrated) return null
  return db.partnerSession ? <Dashboard /> : <Login />
}
