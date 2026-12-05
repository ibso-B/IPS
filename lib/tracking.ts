'use client'

import { useSyncExternalStore } from 'react'

// Live location while an alert is active. Only approximate (≈100 m) values are exposed to the UI.
// Backend: push `state.position` to a location_updates table on each change.

type TrackState = { active: boolean; position: { lat: number; lng: number } | null; error: string | null; updatedAt: number | null }

let state: TrackState = { active: false, position: null, error: null, updatedAt: null }
let watchId: number | null = null
const subs = new Set<() => void>()
const set = (s: Partial<TrackState>) => {
  state = { ...state, ...s }
  subs.forEach((f) => f())
}

export function startTracking() {
  if (!('geolocation' in navigator)) return set({ error: 'unsupported' })
  if (watchId !== null) return
  set({ active: true, error: null })
  watchId = navigator.geolocation.watchPosition(
    (p) =>
      set({
        position: { lat: Math.round(p.coords.latitude * 1000) / 1000, lng: Math.round(p.coords.longitude * 1000) / 1000 },
        updatedAt: Date.now(),
      }),
    () => {
      stopTracking()
      set({ error: 'denied' })
    },
    { enableHighAccuracy: false, maximumAge: 15000 },
  )
}

export function stopTracking() {
  if (watchId !== null && typeof navigator !== 'undefined') navigator.geolocation.clearWatch(watchId)
  watchId = null
  set({ active: false })
}

const SERVER: TrackState = { active: false, position: null, error: null, updatedAt: null }
export function useTracking() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => state,
    () => SERVER,
  )
}
