import type { AlertCase, Helper, NeedType } from '@/types'
import { generateCaseCode } from './caseCode'
import { getDb, updateDb } from './mock-db'
import { stopActiveRecording } from './recordings'
import { stopTracking } from './tracking'

// Demo timing from the spec: 100 m, then +400 m every 10 s, capped at ~5 km.
export const WAVE_MS = 10_000
export const MAX_RADIUS_M = 5000

export function radiusAt(elapsedMs: number) {
  const wave = Math.floor(elapsedMs / WAVE_MS)
  return { wave: wave + 1, radius: Math.min(100 + 400 * wave, MAX_RADIUS_M) }
}

/** Mock density: roughly 6 opted-in members per km² plus a base. */
export function notifiedFor(radiusM: number) {
  const km = radiusM / 1000
  return Math.round(2 + Math.PI * km * km * 6)
}

const MOCK_HELPERS: Helper[] = [
  { name: 'Selam T.', distanceKm: 0.7, mode: 'foot' },
  { name: 'Abebe K.', distanceKm: 1.6, mode: 'vehicle' },
  { name: 'Lensa G.', distanceKm: 0.9, mode: 'foot' },
]

export function createAlert(input: { need: NeedType; audience: AlertCase['audience']; region: string }) {
  const code = generateCaseCode()
  updateDb((d) => {
    d.cases.unshift({ code, createdAt: Date.now(), status: 'active', helpers: [], ownedByMe: true, ...input })
  })
  return code
}

export function getActiveCase() {
  return getDb().cases.find((c) => c.status === 'active' && c.ownedByMe)
}

/** Simulated acceptance. Replace with a Supabase Realtime subscription on alert_acceptances. */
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

export function closeAlert(code: string) {
  stopActiveRecording()
  stopTracking()
  updateDb((d) => {
    const c = d.cases.find((x) => x.code === code)
    if (c) {
      c.status = 'closed'
      c.closedAt = Date.now()
    }
  })
}

/** Creates a closed case for recordings started outside an alert. */
export function createStandaloneCase() {
  const code = generateCaseCode()
  updateDb((d) => {
    d.cases.unshift({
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
