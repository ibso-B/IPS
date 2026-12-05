'use client'

import { useMemo, useState } from 'react'
import { Accessibility, ChevronDown, Clock, Languages, Loader2, LocateFixed, Navigation, Phone, Search } from 'lucide-react'
import { NEED_ICON } from '@/components/sos/sos-flow'
import { Badge, Button, Card, EmptyState, PageHeader, btn } from '@/components/ui/kit'
import { directionsUrl, formatDistance } from '@/lib/distance'
import { LANGS, useT, type TKey } from '@/lib/i18n'
import { requestLocation } from '@/lib/permissions'
import { rankServices, WOREDAS, type RankedService } from '@/lib/services'
import { useDb } from '@/lib/mock-db'
import { cn } from '@/lib/utils'
import type { NeedType } from '@/types'

const NO_FILTERS = { openNow: false, open24: false, accessible: false, myLanguage: false }

function ServiceCard({ s }: { s: RankedService }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const hours = s.hours === '24h' ? t('fh.always') : `${String(s.hours.open).padStart(2, '0')}:00 – ${String(s.hours.close).padStart(2, '0')}:00`
  const reasonKey: Record<RankedService['reasons'][number], TKey> = { open: 'fh.whyOpen', lang: 'fh.whyLang', near: 'fh.whyNear', access: 'fh.whyAccess' }
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-bold">{s.name}</h3>
          <p className="text-sm text-muted-foreground">
            {s.area}
            {s.distanceKm !== null && ` · ${formatDistance(s.distanceKm)}`}
          </p>
        </div>
        <Badge tone={s.open ? 'safe' : 'neutral'}>{s.open ? t('fh.open') : t('fh.closed')}</Badge>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {s.tags.map((tag) => (
          <Badge key={tag} tone="brand">
            {t(`tag.${tag}` as TKey)}
          </Badge>
        ))}
      </div>
      {s.reasons.length > 0 && (
        <p className="text-sm">
          <span className="font-semibold">{t('fh.why')}:</span> <span className="text-muted-foreground">{s.reasons.map((r) => t(reasonKey[r])).join(', ')}</span>
        </p>
      )}
      {open && (
        <dl className="grid gap-2 rounded-xl bg-muted p-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="flex items-center gap-1 font-bold"><Clock className="size-3.5" aria-hidden="true" />{t('fh.hours')}</dt>
            <dd>{hours}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 font-bold"><Languages className="size-3.5" aria-hidden="true" />{t('fh.languages')}</dt>
            <dd>{s.languages.map((l) => LANGS.find((x) => x.code === l)?.native).join(', ')}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 font-bold"><Accessibility className="size-3.5" aria-hidden="true" />{t('fh.access')}</dt>
            <dd>{s.accessible ? t('fh.accessYes') : t('fh.accessNo')}</dd>
          </div>
        </dl>
      )}
      <div className="flex flex-wrap gap-2">
        <a href={`tel:${s.phone}`} className={btn('primary', 'sm')}>
          <Phone className="size-4" aria-hidden="true" />
          {t('fh.call')} {s.phone}
        </a>
        <a href={directionsUrl(s.lat, s.lng)} target="_blank" rel="noreferrer" className={btn('outline', 'sm')}>
          <Navigation className="size-4" aria-hidden="true" />
          {t('fh.directions')}
        </a>
        <Button variant="ghost" size="sm" onClick={() => setOpen(!open)} aria-expanded={open}>
          <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden="true" />
          {open ? t('fh.hide') : t('fh.details')}
        </Button>
      </div>
    </Card>
  )
}

export default function FindHelpPage() {
  const { t, lang } = useT()
  const [category, setCategory] = useState<NeedType>('emergency')
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null)
  const [place, setPlace] = useState<string | null>(null)
  const [gps, setGps] = useState<'idle' | 'loading' | 'denied'>('idle')
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [sort, setSort] = useState<'best' | 'near'>('best')
  const { services } = useDb()
  const results = useMemo(() => rankServices({ list: services ?? undefined, category, origin, lang, query, filters, sort }), [services, category, origin, lang, query, filters, sort])

  const filterDefs: { k: keyof typeof NO_FILTERS; label: string }[] = [
    { k: 'openNow', label: t('fh.openNow') },
    { k: 'open24', label: t('fh.open24') },
    { k: 'accessible', label: t('fh.accessible') },
    { k: 'myLanguage', label: t('fh.myLanguage') },
  ]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('fh.title')} subtitle={t('fh.subtitle')} />
      <div role="tablist" aria-label={t('fh.title')} className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {(Object.keys(NEED_ICON) as NeedType[]).map((n) => {
          const I = NEED_ICON[n]
          return (
            <button
              key={n}
              type="button"
              role="tab"
              aria-selected={category === n}
              onClick={() => setCategory(n)}
              className={cn('flex flex-col items-start gap-2 rounded-2xl border-2 bg-card p-4 text-left', category === n ? 'border-primary bg-secondary' : 'border-border hover:border-input')}
            >
              <I className={cn('size-6', n === 'emergency' ? 'text-emergency' : 'text-primary')} aria-hidden="true" />
              <span className="font-bold">{t(`need.${n}` as TKey)}</span>
              <span className="text-xs text-muted-foreground">{t(`need.${n}Desc` as TKey)}</span>
            </button>
          )
        })}
      </div>

      {category === 'emergency' && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-emergency/30 bg-emergency/5">
          <span className="font-bold">{t('fh.publicLines')}</span>
          <div className="flex gap-2">
            <a href="tel:991" className={btn('emergency', 'sm')}><Phone className="size-4" aria-hidden="true" />991</a>
            <a href="tel:907" className={btn('outline', 'sm')}><Phone className="size-4" aria-hidden="true" />907</a>
          </div>
        </Card>
      )}

      <Card className="flex flex-col gap-4">
        <div className="grid gap-3 md:grid-cols-[auto_1fr_1fr]">
          <Button
            variant="secondary"
            disabled={gps === 'loading'}
            onClick={async () => {
              setGps('loading')
              const r = await requestLocation()
              if (r.coords) {
                setOrigin(r.coords)
                setPlace(t('fh.myLocation'))
                setGps('idle')
                setSort('best')
              } else setGps('denied')
            }}
          >
            {gps === 'loading' ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <LocateFixed className="size-4" aria-hidden="true" />}
            {gps === 'loading' ? t('fh.gpsLoading') : t('fh.gps')}
          </Button>
          <label className="flex flex-col gap-1">
            <span className="sr-only">{t('fh.woreda')}</span>
            <select
              className="min-h-11 rounded-xl border border-input bg-card px-3"
              value={WOREDAS.some((w) => w.name === place) ? place! : ''}
              onChange={(e) => {
                const w = WOREDAS.find((x) => x.name === e.target.value)
                if (w) {
                  setOrigin({ lat: w.lat, lng: w.lng })
                  setPlace(w.name)
                }
              }}
            >
              <option value="">{t('fh.woreda')}</option>
              {WOREDAS.map((w) => (
                <option key={w.name} value={w.name}>{w.name}</option>
              ))}
            </select>
          </label>
          <label className="relative flex items-center">
            <span className="sr-only">{t('common.search')}</span>
            <Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground" aria-hidden="true" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('fh.searchPh')} className="min-h-11 w-full rounded-xl border border-input bg-card pl-9 pr-3" />
          </label>
        </div>
        {gps === 'denied' && <p className="text-sm font-semibold text-emergency" role="status">{t('fh.gpsDenied')}</p>}
        <p className="text-sm text-muted-foreground">{place ? t('fh.using', { place }) : t('fh.noLocation')}</p>
        <div className="flex flex-wrap items-center gap-2">
          {filterDefs.map((f) => (
            <button
              key={f.k}
              type="button"
              aria-pressed={filters[f.k]}
              onClick={() => setFilters({ ...filters, [f.k]: !filters[f.k] })}
              className={cn('min-h-9 rounded-full border px-3 text-sm font-semibold', filters[f.k] ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card')}
            >
              {f.label}
            </button>
          ))}
          <label className="ml-auto flex items-center gap-2 text-sm font-semibold">
            {t('fh.sortLabel')}
            <select value={sort} onChange={(e) => setSort(e.target.value as 'best' | 'near')} className="min-h-9 rounded-lg border border-input bg-card px-2">
              <option value="best">{t('fh.sortBest')}</option>
              <option value="near" disabled={!origin}>{t('fh.sortNear')}</option>
            </select>
          </label>
        </div>
      </Card>

      <div className="flex items-center gap-2">
        <h2 className="text-lg font-bold" aria-live="polite">{t('fh.results', { n: results.length })}</h2>
        <Badge tone="sim">{t('common.sample')}</Badge>
      </div>
      {results.length === 0 ? (
        <EmptyState icon={<Search className="size-7" />} title={t('fh.empty')}>
          <Button variant="outline" onClick={() => { setFilters(NO_FILTERS); setQuery('') }}>{t('fh.emptyAction')}</Button>
        </EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {results.map((s) => <ServiceCard key={s.id} s={s} />)}
        </div>
      )}
    </div>
  )
}
