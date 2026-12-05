export type Lang = 'am' | 'om' | 'en'
export type NeedType = 'emergency' | 'medical' | 'legal' | 'shelter'
export type PermissionState = 'unknown' | 'granted' | 'denied' | 'unsupported'
export type TravelMode = 'foot' | 'vehicle'

export interface Profile {
  id: string
  name: string
  email?: string
  phone: string
  password: string
}

export interface Contact {
  id: string
  name: string
  phone: string
  relation: string
}

export interface Helper {
  name: string
  distanceKm: number
  mode: TravelMode
}

export interface AlertCase {
  /** Supabase alerts.id */
  id?: string
  code: string
  createdAt: number
  status: 'active' | 'closed'
  need: NeedType
  region: string
  audience: { police: boolean; trusted: boolean; community: boolean }
  acceptedAt?: number
  helpers: Helper[]
  closedAt?: number
  ownedByMe: boolean
}

export interface AccessEvent {
  at: number
  event: 'recorded' | 'shareRequested' | 'shared'
}

export interface Recording {
  id: string
  caseCode: string
  createdAt: number
  durationSec: number
  fileName: string
  simulated: boolean
  share: 'private' | 'pending' | 'shared'
  history: AccessEvent[]
}

export interface NearbyAlert {
  id: string
  caseCode: string
  need: NeedType
  distanceKm: number
  area: string
  createdAt: number
  lat: number
  lng: number
  status: 'open' | 'accepted' | 'closed'
}

export interface Service {
  id: string
  name: string
  category: NeedType
  area: string
  lat: number
  lng: number
  phone: string
  languages: Lang[]
  accessible: boolean
  hours: { open: number; close: number } | '24h'
  tags: ('police' | 'hotline' | 'clinic' | 'counseling' | 'legalAid' | 'court' | 'shelter' | 'children')[]
}

export interface Settings {
  lang: Lang | null
  /** Root font-size multiplier, 1 = default. See TEXT_STEPS in lib/a11y.ts */
  textScale: number
  highContrast: boolean
  reduceMotion: boolean
  disguise: boolean
  voiceGuidance: boolean
  /** Chosen by hand when location is off: used as the alert's approximate area. */
  homeWoreda?: string | null
}

export interface DB {
  hydrated: boolean
  settings: Settings
  users: Profile[]
  sessionUserId: string | null
  /** Services loaded from Supabase; null until loaded (falls back to the built-in sample list). */
  services: Service[] | null
  partnerSession: boolean
  contacts: Contact[]
  permissions: { location: PermissionState; mic: PermissionState }
  community: {
    available: boolean
    mode: TravelMode
    lastUpdated: number | null
    nearby: NearbyAlert[]
  }
  cases: AlertCase[]
  recordings: Recording[]
  readSafetyPlan: boolean
}
