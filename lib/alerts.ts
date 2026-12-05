'use client'

import type { RealtimeChannel } from '@supabase/supabase-js'
import type { AlertCase, Helper, NeedType } from '@/types'
import { generateCaseCode } from './caseCode'
import { getDb, updateDb } from './mock-db'
import { requestLocation } from './permissions'
import { WOREDAS } from './services'
import { stopActiveRecording } from './recordings'
import { currentUserId, supabase } from './supabase'
import { onUserLoaded, toHelper } from './sync'
import { getRawPosition, startTracking, stopTracking } from './tracking'

// Demo timing from the spec: 100 m, then +400 m every 10 s, capped at 5 km. Use 30 s in real use.
export const WAVE_MS = 10_000
export const MAX_RADIUS_M = 5000

export function radiusAt(elapsedMs: number) {
  const wave = Math.floor(elapsedMs / WAVE_MS)
  return { wave: wave + 1, radius: Math.min(100 + 400 * wave, MAX_RADIUS_M) }
}

/** Rough estimate shown in the UI: ~6 opted-in members per km² plus a base. */
export function notifiedFor(radiusM: number) {
  const km = radiusM / 1000
  return Math.round(2 + Math.PI * km * km * 6)
}

const round3 = (n: number) => Math.round(n * 1000) / 1000 // ≈100 m, what helpers see before accepting

export async function createAlert(input: { need: NeedType; audience: AlertCase['audience']; region: string }) {
  const userId = await currentUserId()
  if (!userId) throw new Error('Please sign in again.')

  // Never let the location prompt hold up an SOS: send after 6 s without it (location is added later).
  const loc = await Promise.race([requestLocation(), new Promise<{ coords?: undefined }>((r) => setTimeout(() => r({}), 6000))])
  const pos = loc.coords ?? null
  // No GPS: use the woreda chosen by hand (centre of the area) so nearby helpers still see it.
  const home = getDb().settings.homeWoreda
  const area = !pos && home ? WOREDAS.find((w) => w.name === home) : undefined
  const approx = pos ?? (area ? { lat: area.lat, lng: area.lng } : null)
  const code = generateCaseCode()

  const { data, error } = await supabase
    .from('alerts')
    .insert({
      survivor_id: userId,
      case_code: code,
      need: input.need,
      region: input.region,
      audience: input.audience,
      approx_lat: approx ? round3(approx.lat) : null,
      approx_lng: approx ? round3(approx.lng) : null,
      current_radius: 100,
      status: 'active',
    })
    .select('id')
    .single()
  if (error || !data) throw new Error(error?.message ?? 'Could not send the alert.')

  if (pos) await supabase.from('alert_locations').insert({ alert_id: data.id, lat: pos.lat, lng: pos.lng })

  const c: AlertCase = { id: data.id, code, createdAt: Date.now(), status: 'active', helpers: [], ownedByMe: true, ...input }
  updateDb((d) => {
    d.cases.unshift(c)
  })
  startTracking()
  startRunner(c, !!pos)
  return code
}

export function getActiveCase() {
  return getDb().cases.find((x) => x.status === 'active' && x.ownedByMe)
}

// ---------- while an alert is active: waves, live location, acceptances ----------
let runner: { code: string; timers: ReturnType<typeof setInterval>[]; channel: RealtimeChannel } | null = null

function startRunner(c: AlertCase, hasApprox: boolean) {
  if (!c.id) return
  stopRunner()
  const alertId = c.id
  let lastRadius = 0
  let approxSet = hasApprox

  const refreshAcceptances = async () => {
    const { data } = await supabase
      .from('alert_acceptances')
      .select('alert_id, helper_name, travel_mode, distance_m, created_at')
      .eq('alert_id', alertId)
      .order('created_at')
    if (!data?.length) return
    updateDb((d) => {
      const x = d.cases.find((y) => y.id === alertId)
      if (!x) return
      x.helpers = data.map(toHelper)
      x.acceptedAt ??= Date.parse(data[0].created_at)
    })
  }

  const timers = [
    // Expanding waves: write the current radius so helpers inside it see the alert.
    setInterval(() => {
      const cur = getDb().cases.find((x) => x.id === alertId)
      if (!cur || cur.status !== 'active') return stopRunner()
      if (cur.helpers.length > 0) return // stop growing once someone accepted
      const { radius } = radiusAt(Date.now() - cur.createdAt)
      if (radius !== lastRadius) {
        lastRadius = radius
        supabase.from('alerts').update({ current_radius: radius }).eq('id', alertId).then()
      }
    }, 1000),
    // Live location every 5 s (precise; readable only by the survivor and accepted helpers).
    setInterval(() => {
      const p = getRawPosition()
      if (!p) return
      if (!approxSet) {
        approxSet = true
        supabase.from('alerts').update({ approx_lat: round3(p.lat), approx_lng: round3(p.lng) }).eq('id', alertId).then()
      }
      supabase.from('alert_locations').insert({ alert_id: alertId, lat: p.lat, lng: p.lng }).then()
    }, 5000),
    // Fallback poll in case realtime is slow.
    setInterval(refreshAcceptances, 5000),
  ]

  const channel = supabase
    .channel('acc-' + alertId)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alert_acceptances', filter: `alert_id=eq.${alertId}` }, () => refreshAcceptances())
    .subscribe()

  runner = { code: c.code, timers, channel }
  refreshAcceptances()
}

function stopRunner() {
  if (!runner) return
  runner.timers.forEach(clearInterval)
  supabase.removeChannel(runner.channel)
  runner = null
}

/** After a page reload, pick up an alert that is still active. */
export function resumeActiveAlert() {
  const c = getActiveCase()
  if (c?.id && !runner) {
    startTracking()
    startRunner(c, true)
  }
}
onUserLoaded(resumeActiveAlert)

/** Local-only demo helper (single-phone demos). Real acceptances come from Supabase. */
const MOCK_HELPERS: Helper[] = [
  { name: 'Selam T.', distanceKm: 0.7, mode: 'foot' },
  { name: 'Abebe K.', distanceKm: 1.6, mode: 'vehicle' },
  { name: 'Lensa G.', distanceKm: 0.9, mode: 'foot' },
]
export function simulateAccept(code: string, helper?: Helper) {
  updateDb((d) => {
    const c = d.cases.find((x) => x.code === code)
    if (!c || c.status !== 'active') return
    const h = helper ?? MOCK_HELPERS[c.helpers.length % MOCK_HELPERS.length]
    if (c.helpers.some((x) => x.name === h.name)) return
    c.helpers.push(h)
    c.acceptedAt ??= Date.now()
  })
}

/** "I'm safe": stop everything, upload the recording, close the alert. */
export async function closeAlert(code: string) {
  stopRunner()
  await stopActiveRecording()
  stopTracking()
  const c = getDb().cases.find((x) => x.code === code)
  if (c?.id) await supabase.from('alerts').update({ status: 'resolved', resolved_at: new Date().toISOString() }).eq('id', c.id)
  updateDb((d) => {
    const x = d.cases.find((y) => y.code === code)
    if (x) {
      x.status = 'closed'
      x.closedAt = Date.now()
    }
  })
}

/** Creates a closed case for recordings started outside an alert. */
export async function createStandaloneCase() {
  const userId = await currentUserId()
  if (!userId) throw new Error('Please sign in again.')
  const code = generateCaseCode()
  const { data, error } = await supabase
    .from('alerts')
    .insert({
      survivor_id: userId,
      case_code: code,
      need: 'emergency',
      region: 'Addis Ababa',
      audience: { police: false, trusted: false, community: false },
      status: 'resolved',
      resolved_at: new Date().toISOString(),
      standalone: true,
    })
    .select('id')
    .single()
  if (error || !data) throw new Error(error?.message ?? 'Could not create a case.')
  updateDb((d) => {
    d.cases.unshift({
      id: data.id,
      code,
      createdAt: Date.now(),
      status: 'closed',
      closedAt: Date.now(),
      need: 'emergency',
      region: 'Addis Ababa',
      audience: { police: false, trusted: false, community: false },
      helpers: [],
      ownedByMe: true,
    })
  })
  return code
}
