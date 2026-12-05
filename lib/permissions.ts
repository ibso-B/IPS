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
    // "prompt": not decided in the browser, so clear an old "blocked" left over from a failed attempt.
    return save(kind, 'unknown')
  } catch {
    return null
  }
}

export function requestLocation(): Promise<{ state: PermissionState; coords?: { lat: number; lng: number }; unavailable?: boolean }> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve({ state: save('location', 'unsupported') })
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ state: save('location', 'granted'), coords: { lat: p.coords.latitude, lng: p.coords.longitude } }),
      (e) =>
        // Code 1 = the person or browser refused. Codes 2/3 = allowed, but no position yet
        // (GPS off, indoors, device Location Services off): don't call that "blocked".
        e.code === 1
          ? resolve({ state: save('location', 'denied') })
          : resolve({ state: save('location', 'granted'), unavailable: true }),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 },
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
