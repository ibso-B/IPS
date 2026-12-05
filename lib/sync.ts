'use client'

import type { AlertCase, Helper, NeedType, Recording, Service, TravelMode } from '@/types'
import { getDb, updateDb } from './mock-db'
import { supabase } from './supabase'

// Loads the signed-in user's data from Supabase into the local store.

type AlertRow = {
  id: string
  case_code: string | null
  status: string
  need: string | null
  region: string | null
  audience: AlertCase['audience'] | null
  created_at: string
  resolved_at: string | null
}
type AcceptRow = { alert_id: string; helper_name: string | null; travel_mode: string | null; distance_m: number | null; created_at: string }

const NEEDS: NeedType[] = ['emergency', 'medical', 'legal', 'shelter']
export const asNeed = (n: string | null | undefined): NeedType => (NEEDS.includes(n as NeedType) ? (n as NeedType) : 'emergency')
export const asMode = (m: string | null | undefined): TravelMode => (m === 'vehicle' ? 'vehicle' : 'foot')

export function toHelper(a: AcceptRow): Helper {
  return { name: a.helper_name || 'Community member', distanceKm: (a.distance_m ?? 500) / 1000, mode: asMode(a.travel_mode) }
}

export async function loadUserData(userId: string, email?: string) {
  const [profile, contacts, alerts] = await Promise.all([
    supabase.from('profiles').select('full_name, phone, available, travel_mode, role').eq('id', userId).maybeSingle(),
    supabase.from('trusted_contacts').select('id, name, phone, relation').eq('user_id', userId).order('created_at'),
    supabase
      .from('alerts')
      .select('id, case_code, status, need, region, audience, created_at, resolved_at')
      .eq('survivor_id', userId)
      .order('created_at', { ascending: false })
      .limit(50),
  ])
  const alertRows = (alerts.data ?? []) as AlertRow[]
  const ids = alertRows.map((a) => a.id)

  const [accepts, recs] = ids.length
    ? await Promise.all([
        supabase.from('alert_acceptances').select('alert_id, helper_name, travel_mode, distance_m, created_at').in('alert_id', ids).order('created_at'),
        supabase.from('recordings').select('id, alert_id, file_path, started_at, ended_at').in('alert_id', ids),
      ])
    : [{ data: [] }, { data: [] }]

  const acceptRows = (accepts.data ?? []) as AcceptRow[]
  const codeById = new Map(alertRows.map((a) => [a.id, a.case_code ?? '']))

  const cases: AlertCase[] = alertRows.map((a) => {
    const acc = acceptRows.filter((x) => x.alert_id === a.id)
    return {
      id: a.id,
      code: a.case_code ?? a.id.slice(0, 8),
      createdAt: Date.parse(a.created_at),
      status: a.status === 'active' || a.status === 'accepted' ? 'active' : 'closed',
      need: asNeed(a.need),
      region: a.region ?? 'Addis Ababa',
      audience: a.audience ?? { police: true, trusted: true, community: true },
      helpers: acc.map(toHelper),
      acceptedAt: acc[0] ? Date.parse(acc[0].created_at) : undefined,
      closedAt: a.resolved_at ? Date.parse(a.resolved_at) : undefined,
      ownedByMe: true,
    }
  })

  const p = profile.data
  updateDb((d) => {
    const prevRecs = new Map(d.recordings.map((r) => [r.id, r]))
    if (d.sessionUserId !== userId) d.community.nearby = []
    d.sessionUserId = userId
    d.users = [{ id: userId, name: p?.full_name || email?.split('@')[0] || 'Friend', email, phone: p?.phone ?? '', password: '' }]
    d.contacts = (contacts.data ?? []).map((c) => ({ id: c.id, name: c.name ?? '', phone: c.phone ?? '', relation: c.relation ?? '' }))
    d.cases = cases
    d.recordings = ((recs.data ?? []) as { id: string; alert_id: string; file_path: string | null; started_at: string | null; ended_at: string | null }[]).map(
      (r): Recording => {
        const prev = prevRecs.get(r.id)
        const start = r.started_at ? Date.parse(r.started_at) : Date.now()
        const end = r.ended_at ? Date.parse(r.ended_at) : start
        return {
          id: r.id,
          caseCode: codeById.get(r.alert_id) ?? '',
          createdAt: start,
          durationSec: Math.max(1, Math.round((end - start) / 1000)),
          fileName: (r.file_path ?? '').split('/').pop() || 'recording.webm',
          simulated: false,
          share: prev?.share ?? 'private',
          history: prev?.history ?? [{ at: start, event: 'recorded' }],
        }
      },
    )
    d.community.available = !!p?.available
    d.community.mode = asMode(p?.travel_mode)
    if (p?.role !== 'partner') d.partnerSession = false
  })
  return { name: p?.full_name ?? '', role: p?.role ?? 'user' }
}

export function clearUserData() {
  updateDb((d) => {
    d.sessionUserId = null
    d.partnerSession = false
    d.users = []
    d.contacts = []
    d.cases = []
    d.recordings = []
    d.community = { available: false, mode: d.community.mode, lastUpdated: null, nearby: [] }
  })
}

// ---------- services directory ----------
const TYPE_TO_CATEGORY: Record<string, NeedType> = { police: 'emergency', support: 'emergency', medical: 'medical', legal: 'legal', shelter: 'shelter' }
const TYPE_TO_TAG: Record<string, Service['tags'][number]> = { police: 'police', support: 'counseling', medical: 'clinic', legal: 'legalAid', shelter: 'shelter' }

export async function loadServices() {
  const { data, error } = await supabase.from('services').select('*')
  if (error || !data?.length) return
  const list: Service[] = data
    .filter((s) => s.lat != null && s.lng != null)
    .map((s) => ({
      id: s.id,
      name: s.name ?? '',
      category: TYPE_TO_CATEGORY[s.type] ?? 'emergency',
      area: s.woreda ?? '',
      lat: s.lat,
      lng: s.lng,
      phone: s.phone ?? '',
      languages: (s.languages ?? ['am']).filter((l: string) => l === 'am' || l === 'om' || l === 'en'),
      accessible: !!s.accessible,
      hours: s.open_hour != null && s.close_hour != null ? { open: s.open_hour, close: s.close_hour } : '24h',
      tags: [TYPE_TO_TAG[s.type] ?? 'hotline'],
    }))
  updateDb((d) => {
    d.services = list
  })
}

// ---------- start-up ----------
let started = false
export function initSync() {
  if (started) return
  started = true
  loadServices()
  verifySession()
  supabase.auth.onAuthStateChange((event, session) => {
    // Don't call Supabase synchronously inside this callback (supabase-js deadlock).
    setTimeout(() => {
      if (event === 'SIGNED_OUT') clearUserData()
      else if (event === 'SIGNED_IN' && session && getDb().sessionUserId !== session.user.id)
        loadUserData(session.user.id, session.user.email).then(afterLoad)
    }, 0)
  })
}

/** Checks the saved sign-in with Supabase; a stale or deleted account is signed out. */
async function verifySession() {
  const { data } = await supabase.auth.getSession()
  if (!data.session) {
    if (getDb().sessionUserId) clearUserData()
    return
  }
  const { data: u, error } = await supabase.auth.getUser()
  if (!u.user) {
    // Only an auth error means the account is gone; keep the session on a network error.
    if (error && (error.status === 401 || error.status === 403 || /not.*found|invalid|expired/i.test(error.message))) {
      await supabase.auth.signOut({ scope: 'local' })
      clearUserData()
    }
    return
  }
  loadUserData(u.user.id, u.user.email).then(afterLoad)
}

let afterLoadHook: (() => void) | null = null
/** lib/alerts registers this to resume an active alert after a reload. */
export function onUserLoaded(fn: () => void) {
  afterLoadHook = fn
}
function afterLoad() {
  afterLoadHook?.()
}
