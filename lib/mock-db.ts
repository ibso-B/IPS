'use client'

import { useSyncExternalStore } from 'react'
import type { DB } from '@/types'

/*
 * Local client store (cached in localStorage). The source of truth is Supabase:
 * lib/sync.ts loads the signed-in user's data into this store, and the lib/*.ts
 * adapters write to Supabase first and then update the store so the UI re-renders.
 */

const KEY = 'dimts.db.v2'

export const DEFAULT_DB: DB = {
  hydrated: false,
  settings: { lang: null, textScale: 1, highContrast: false, reduceMotion: false, disguise: false, voiceGuidance: false },
  users: [],
  sessionUserId: null,
  services: null,
  partnerSession: false,
  contacts: [],
  permissions: { location: 'unknown', mic: 'unknown' },
  community: { available: false, mode: 'foot', lastUpdated: null, nearby: [] },
  cases: [],
  recordings: [],
  readSafetyPlan: false,
}

let cache: DB | null = null
const listeners = new Set<() => void>()

function load(): DB {
  if (cache) return cache
  try {
    // Drop the old mock store (demo users and passwords) from before Supabase.
    localStorage.removeItem('dimts.db.v1')
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<DB>) : {}
    cache = {
      ...DEFAULT_DB,
      ...parsed,
      settings: { ...DEFAULT_DB.settings, ...parsed.settings },
      community: { ...DEFAULT_DB.community, ...parsed.community },
      permissions: { ...DEFAULT_DB.permissions, ...parsed.permissions },
      hydrated: true,
    }
    // Older saves stored text size as a named step.
    const legacy = cache.settings.textScale as unknown
    if (typeof legacy !== 'number') cache.settings.textScale = legacy === 'xl' ? 1.25 : legacy === 'large' ? 1.125 : 1
  } catch {
    cache = { ...DEFAULT_DB, hydrated: true }
  }
  return cache
}

export function getDb(): DB {
  return load()
}

export function updateDb(fn: (draft: DB) => void) {
  const next = structuredClone(load())
  fn(next)
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {}
  listeners.forEach((l) => l())
}

export function resetDb() {
  const lang = load().settings.lang
  cache = { ...structuredClone(DEFAULT_DB), hydrated: true }
  cache.settings.lang = lang
  localStorage.setItem(KEY, JSON.stringify(cache))
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null
      cb()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', onStorage)
  }
}

export function useDb(): DB {
  return useSyncExternalStore(subscribe, load, () => DEFAULT_DB)
}

export const uid = () => Math.random().toString(36).slice(2, 10)
