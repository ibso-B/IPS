import type { NearbyAlert, NeedType, TravelMode } from '@/types'
import { generateCaseCode } from './caseCode'
import { getDb, uid, updateDb } from './mock-db'
import { simulateAccept } from './alerts'

const AREAS = [
  { area: 'Bole', lat: 8.995, lng: 38.79 },
  { area: 'Kirkos', lat: 9.005, lng: 38.755 },
  { area: 'Arada', lat: 9.035, lng: 38.75 },
  { area: 'Yeka', lat: 9.04, lng: 38.8 },
]
const NEEDS: NeedType[] = ['emergency', 'medical', 'shelter', 'emergency']

export function setAvailability(available: boolean) {
  updateDb((d) => {
    d.community.available = available
    d.community.lastUpdated = available ? Date.now() : d.community.lastUpdated
  })
}

export function setTravelMode(mode: TravelMode) {
  updateDb((d) => {
    d.community.mode = mode
  })
}

export function touchLocation() {
  updateDb((d) => {
    d.community.lastUpdated = Date.now()
  })
}

/** Simulated incoming alert. Replace with Realtime subscription filtered by radius on the server. */
export function simulateIncomingAlert(): NearbyAlert {
  const a = AREAS[Math.floor(Math.random() * AREAS.length)]
  const alert: NearbyAlert = {
    id: uid(),
    caseCode: generateCaseCode(),
    need: NEEDS[Math.floor(Math.random() * NEEDS.length)],
    distanceKm: Math.round((0.3 + Math.random() * 2.2) * 10) / 10,
    area: a.area,
    lat: a.lat + (Math.random() - 0.5) * 0.004,
    lng: a.lng + (Math.random() - 0.5) * 0.004,
    createdAt: Date.now(),
    status: 'open',
  }
  updateDb((d) => {
    d.community.nearby.unshift(alert)
    d.community.nearby = d.community.nearby.slice(0, 6)
  })
  return alert
}

export function acceptNearby(id: string) {
  const db = getDb()
  const a = db.community.nearby.find((x) => x.id === id)
  updateDb((d) => {
    const x = d.community.nearby.find((y) => y.id === id)
    if (x) x.status = 'accepted'
  })
  // If this mirrors the survivor's own demo alert on this device, mark it accepted there too.
  if (a && db.cases.some((c) => c.code === a.caseCode))
    simulateAccept(a.caseCode, { name: db.users.find((u) => u.id === db.sessionUserId)?.name ?? 'Community member', distanceKm: a.distanceKm, mode: db.community.mode })
}

export function closeNearby(id: string) {
  updateDb((d) => {
    const x = d.community.nearby.find((y) => y.id === id)
    if (x) x.status = 'closed'
  })
}

export function dismissNearby(id: string) {
  updateDb((d) => {
    d.community.nearby = d.community.nearby.filter((y) => y.id !== id)
  })
}
