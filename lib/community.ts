'use client'

import type { RealtimeChannel } from '@supabase/supabase-js'
import type { NearbyAlert, TravelMode } from '@/types'
import { etaMinutes, haversineKm } from './distance'
import { getDb, updateDb } from './mock-db'
import { WOREDAS } from './services'
import { currentUserId, supabase } from './supabase'
import { asNeed } from './sync'

// Helper side. While "available" is on: share location to the profile, and list active
// alerts whose current radius reaches this helper (realtime + 5 s fallback poll).

let myPos: { lat: number; lng: number } | null = null
let comm: { watchId: number | null; timer: ReturnType<typeof setInterval>; channel: RealtimeChannel } | null = null
let lastSaved = 0

const nearestArea = (lat: number, lng: number) =>
  WOREDAS.map((w) => ({ w, d: haversineKm({ lat, lng }, w) })).sort((a, b) => a.d - b.d)[0]?.w.name ?? 'Addis Ababa'

async function saveProfile(patch: Record<string, unknown>) {
  const id = await currentUserId()
  if (id) await supabase.from('profiles').update(patch).eq('id', id)
}

export async function setAvailability(available: boolean) {
  updateDb((d) => {
    d.community.available = available
    d.community.lastUpdated = available ? Date.now() : d.community.lastUpdated
  })
  await saveProfile({ available })
}

export async function setTravelMode(mode: TravelMode) {
  updateDb((d) => {
    d.community.mode = mode
  })
  await saveProfile({ travel_mode: mode })
}

/** Kept for the page's periodic refresh; the real location save happens in startCommunity. */
export function touchLocation() {}

export function startCommunity() {
  if (comm) return
  let watchId: number | null = null
  if ('geolocation' in navigator) {
    watchId = navigator.geolocation.watchPosition(
      (p) => {
        myPos = { lat: p.coords.latitude, lng: p.coords.longitude }
        if (Date.now() - lastSaved < 8000) return
        lastSaved = Date.now()
        saveProfile({ last_lat: myPos.lat, last_lng: myPos.lng, last_seen: new Date().toISOString(), available: true })
        updateDb((d) => {
          d.community.lastUpdated = Date.now()
        })
        refreshNearby()
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000 },
    )
  }
  const channel = supabase
    .channel('helper-alerts')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, () => refreshNearby())
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alert_locations' }, () => refreshNearby())
    .subscribe()
  comm = { watchId, timer: setInterval(refreshNearby, 5000), channel }
  refreshNearby()
}

export function stopCommunity() {
  if (!comm) return
  if (comm.watchId !== null) navigator.geolocation.clearWatch(comm.watchId)
  clearInterval(comm.timer)
  supabase.removeChannel(comm.channel)
  comm = null
}

const STALE_MS = 3 * 60 * 60 * 1000 // 3 hours
let refreshing = false
async function refreshNearby() {
  const me = getDb().sessionUserId
  if (!me || !myPos || refreshing) return
  refreshing = true
  try {
    const { data } = await supabase
      .from('alerts')
      .select('id, survivor_id, case_code, need, approx_lat, approx_lng, current_radius, created_at')
      .eq('status', 'active')
      // Ignore alerts left open by mistake (tab closed without "I'm safe").
      .gte('created_at', new Date(Date.now() - STALE_MS).toISOString())
    const rows = data ?? []
    const prev = getDb().community.nearby
    const acceptedIds = prev.filter((n) => n.status === 'accepted').map((n) => n.id)

    // Precise latest location for alerts I accepted (RLS only allows this after accepting).
    const live = new Map<string, { lat: number; lng: number }>()
    for (const id of acceptedIds) {
      const { data: loc } = await supabase.from('alert_locations').select('lat, lng').eq('alert_id', id).order('created_at', { ascending: false }).limit(1).maybeSingle()
      if (loc) live.set(id, loc)
    }

    const pos = myPos
    const open: NearbyAlert[] = rows
      .filter((a) => a.survivor_id !== me && a.approx_lat != null && a.approx_lng != null)
      .map((a) => ({ a, km: haversineKm(pos, { lat: a.approx_lat, lng: a.approx_lng }) }))
      .filter(({ a, km }) => km * 1000 <= (a.current_radius ?? 100) || acceptedIds.includes(a.id))
      .map(({ a, km }) => ({
        id: a.id,
        caseCode: a.case_code ?? '',
        need: asNeed(a.need),
        distanceKm: Math.round(km * 100) / 100,
        area: nearestArea(a.approx_lat, a.approx_lng),
        createdAt: Date.parse(a.created_at),
        lat: live.get(a.id)?.lat ?? a.approx_lat,
        lng: live.get(a.id)?.lng ?? a.approx_lng,
        status: 'open' as const,
      }))

    updateDb((d) => {
      const before = new Map(d.community.nearby.map((n) => [n.id, n]))
      const merged: NearbyAlert[] = open.map((n) => {
        const old = before.get(n.id)
        return old && old.status !== 'open' ? { ...n, status: old.status } : n
      })
      // Accepted alerts that are no longer active were closed by the survivor.
      for (const old of d.community.nearby)
        if (old.status !== 'open' && !merged.some((m) => m.id === old.id)) merged.push({ ...old, status: 'closed' })
      d.community.nearby = merged.slice(0, 10)
    })
  } finally {
    refreshing = false
  }
}

export async function acceptNearby(id: string) {
  const db = getDb()
  const a = db.community.nearby.find((x) => x.id === id)
  const me = db.sessionUserId
  if (!a || !me) return
  const name = db.users.find((u) => u.id === me)?.name ?? ''
  const [first, last] = name.trim().split(/\s+/)
  const { error } = await supabase.from('alert_acceptances').insert({
    alert_id: id,
    user_id: me,
    eta_minutes: etaMinutes(a.distanceKm, db.community.mode),
    helper_name: first ? `${first}${last ? ` ${last[0]}.` : ''}` : 'Community member',
    travel_mode: db.community.mode,
    distance_m: Math.round(a.distanceKm * 1000),
  })
  if (error && !/duplicate/i.test(error.message)) throw new Error(error.message)
  updateDb((d) => {
    const x = d.community.nearby.find((y) => y.id === id)
    if (x) x.status = 'accepted'
  })
  refreshNearby()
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
