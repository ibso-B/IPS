import type { Lang, NeedType, Service } from '@/types'
import { haversineKm } from './distance'

// Fallback SAMPLE listings, used only if the Supabase `services` table can't be loaded (see lib/sync.ts).
export const SERVICES: Service[] = [
  { id: 's1', name: 'Bole Sample Police Women & Children Desk', category: 'emergency', area: 'Bole', lat: 8.996, lng: 38.787, phone: '+251 11 000 0101', languages: ['am', 'en'], accessible: true, hours: '24h', tags: ['police'] },
  { id: 's2', name: 'Arada Sample Police Station', category: 'emergency', area: 'Arada', lat: 9.036, lng: 38.752, phone: '+251 11 000 0102', languages: ['am', 'om'], accessible: false, hours: '24h', tags: ['police'] },
  { id: 's3', name: 'Sample Women’s Support Hotline', category: 'emergency', area: 'Addis Ababa', lat: 9.01, lng: 38.76, phone: '+251 11 000 0103', languages: ['am', 'om', 'en'], accessible: true, hours: '24h', tags: ['hotline', 'counseling'] },
  { id: 's4', name: 'Adama Sample Police Desk', category: 'emergency', area: 'Adama', lat: 8.54, lng: 39.27, phone: '+251 22 000 0104', languages: ['om', 'am'], accessible: true, hours: '24h', tags: ['police'] },
  { id: 's5', name: 'Bole Sample Health Centre', category: 'medical', area: 'Bole', lat: 8.99, lng: 38.795, phone: '+251 11 000 0201', languages: ['am', 'en'], accessible: true, hours: { open: 8, close: 20 }, tags: ['clinic', 'counseling'] },
  { id: 's6', name: 'Kirkos Sample One-Stop Care Unit', category: 'medical', area: 'Kirkos', lat: 9.007, lng: 38.752, phone: '+251 11 000 0202', languages: ['am', 'om', 'en'], accessible: true, hours: '24h', tags: ['clinic', 'counseling', 'children'] },
  { id: 's7', name: 'Yeka Sample Clinic', category: 'medical', area: 'Yeka', lat: 9.042, lng: 38.805, phone: '+251 11 000 0203', languages: ['am'], accessible: false, hours: { open: 8, close: 17 }, tags: ['clinic'] },
  { id: 's8', name: 'Adama Sample Hospital', category: 'medical', area: 'Adama', lat: 8.545, lng: 39.268, phone: '+251 22 000 0204', languages: ['om', 'am', 'en'], accessible: true, hours: '24h', tags: ['clinic'] },
  { id: 's9', name: 'Addis Sample Legal Aid Desk', category: 'legal', area: 'Arada', lat: 9.033, lng: 38.748, phone: '+251 11 000 0301', languages: ['am', 'en'], accessible: true, hours: { open: 8, close: 17 }, tags: ['legalAid'] },
  { id: 's10', name: 'Sample Women Lawyers Clinic', category: 'legal', area: 'Kirkos', lat: 9.01, lng: 38.758, phone: '+251 11 000 0302', languages: ['am', 'om', 'en'], accessible: false, hours: { open: 9, close: 16 }, tags: ['legalAid', 'court'] },
  { id: 's11', name: 'Adama Sample Court Support Office', category: 'legal', area: 'Adama', lat: 8.538, lng: 39.275, phone: '+251 22 000 0303', languages: ['om', 'am'], accessible: true, hours: { open: 8, close: 17 }, tags: ['court', 'legalAid'] },
  { id: 's12', name: 'Sample Safe House — Central', category: 'shelter', area: 'Lideta', lat: 9.012, lng: 38.735, phone: '+251 11 000 0401', languages: ['am', 'om'], accessible: true, hours: '24h', tags: ['shelter', 'children', 'counseling'] },
  { id: 's13', name: 'Sample Women’s Rehabilitation Shelter', category: 'shelter', area: 'Kolfe Keranio', lat: 9.02, lng: 38.69, phone: '+251 11 000 0402', languages: ['am', 'en'], accessible: false, hours: '24h', tags: ['shelter'] },
  { id: 's14', name: 'Adama Sample Safe Shelter', category: 'shelter', area: 'Adama', lat: 8.55, lng: 39.28, phone: '+251 22 000 0403', languages: ['om', 'am'], accessible: true, hours: '24h', tags: ['shelter', 'children'] },
]

export const WOREDAS = [
  { name: 'Bole', lat: 8.995, lng: 38.79 },
  { name: 'Kirkos', lat: 9.005, lng: 38.755 },
  { name: 'Arada', lat: 9.035, lng: 38.75 },
  { name: 'Yeka', lat: 9.04, lng: 38.8 },
  { name: 'Lideta', lat: 9.012, lng: 38.737 },
  { name: 'Kolfe Keranio', lat: 9.02, lng: 38.7 },
  { name: 'Adama', lat: 8.54, lng: 39.27 },
]

export function isOpen(s: Service, d = new Date()) {
  if (s.hours === '24h') return true
  const h = d.getHours() + d.getMinutes() / 60
  return h >= s.hours.open && h < s.hours.close
}

export type RankedService = Service & { distanceKm: number | null; open: boolean; reasons: ('open' | 'lang' | 'near' | 'access')[] }

/**
 * Transparent ranking — not distance alone. Score = open now (+3), speaks user's language (+2),
 * accessible (+1), and closeness (up to +3, fading over 10 km).
 */
export function rankServices(opts: {
  list?: Service[]
  category: NeedType
  origin: { lat: number; lng: number } | null
  lang: Lang
  query: string
  filters: { openNow: boolean; open24: boolean; accessible: boolean; myLanguage: boolean }
  sort: 'best' | 'near'
}): RankedService[] {
  const q = opts.query.trim().toLowerCase()
  return (opts.list ?? SERVICES).filter((s) => s.category === opts.category)
    .map((s) => {
      const distanceKm = opts.origin ? haversineKm(opts.origin, s) : null
      const open = isOpen(s)
      const reasons: RankedService['reasons'] = []
      if (open) reasons.push('open')
      if (s.languages.includes(opts.lang)) reasons.push('lang')
      if (distanceKm !== null && distanceKm < 3) reasons.push('near')
      if (s.accessible) reasons.push('access')
      return { ...s, distanceKm, open, reasons }
    })
    .filter((s) => !q || s.name.toLowerCase().includes(q) || s.area.toLowerCase().includes(q))
    .filter((s) => !opts.filters.openNow || s.open)
    .filter((s) => !opts.filters.open24 || s.hours === '24h')
    .filter((s) => !opts.filters.accessible || s.accessible)
    .filter((s) => !opts.filters.myLanguage || s.languages.includes(opts.lang))
    .sort((a, b) => {
      const da = a.distanceKm ?? 999
      const dbb = b.distanceKm ?? 999
      if (opts.sort === 'near') return da - dbb
      const score = (s: RankedService, d: number) =>
        (s.open ? 3 : 0) + (s.languages.includes(opts.lang) ? 2 : 0) + (s.accessible ? 1 : 0) + Math.max(0, 3 - (d / 10) * 3)
      return score(b, dbb) - score(a, da)
    })
}
