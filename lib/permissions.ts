import type { PermissionState } from '@/types'
import { updateDb } from './mock-db'

function save(kind: 'location' | 'mic', s: PermissionState) {
  updateDb((d) => {
    d.permissions[kind] = s
  })
  return s
}

export async function queryPermission(kind: 'location' | 'mic'): Promise<PermissionState | null> {
  try {
    const r = await navigator.permissions.query({ name: (kind === 'location' ? 'geolocation' : 'microphone') as PermissionName })
    if (r.state === 'granted') return save(kind, 'granted')
    if (r.state === 'denied') return save(kind, 'denied')
    return null
  } catch {
    return null
  }
}

export function requestLocation(): Promise<{ state: PermissionState; coords?: { lat: number; lng: number } }> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve({ state: save('location', 'unsupported') })
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ state: save('location', 'granted'), coords: { lat: p.coords.latitude, lng: p.coords.longitude } }),
      () => resolve({ state: save('location', 'denied') }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    )
  })
}

export async function requestMic(): Promise<PermissionState> {
  if (!navigator.mediaDevices?.getUserMedia) return save('mic', 'unsupported')
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true })
    s.getTracks().forEach((t) => t.stop())
    return save('mic', 'granted')
  } catch {
    return save('mic', 'denied')
  }
}
