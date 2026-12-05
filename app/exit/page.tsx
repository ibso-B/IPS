'use client'

import Link from 'next/link'
import { Cloud, CloudLightning, CloudSun, Droplets, Gauge, Sun, Thermometer, Wind, type LucideIcon } from 'lucide-react'
import { useT } from '@/lib/i18n'

type Day = { icon: LucideIcon; hi: number; lo: number; storm?: boolean }
const WEEK: Day[] = [
  { icon: CloudSun, hi: 24, lo: 13 },
  { icon: Sun, hi: 25, lo: 12 },
  { icon: CloudLightning, hi: 21, lo: 12, storm: true },
  { icon: Cloud, hi: 22, lo: 13 },
  { icon: CloudSun, hi: 24, lo: 14 },
  { icon: CloudLightning, hi: 20, lo: 11, storm: true },
  { icon: Sun, hi: 23, lo: 12 },
]
const HOURS: { h: string; icon: LucideIcon; temp: number; storm?: boolean }[] = [
  { h: '10:00', icon: CloudSun, temp: 21 },
  { h: '12:00', icon: Sun, temp: 23 },
  { h: '14:00', icon: CloudSun, temp: 24 },
  { h: '16:00', icon: CloudLightning, temp: 20, storm: true },
  { h: '18:00', icon: Cloud, temp: 18 },
  { h: '20:00', icon: Cloud, temp: 16 },
]
const RANGE = { min: 11, max: 25 }

function WeatherIcon({ icon: Icon, storm, className }: { icon: LucideIcon; storm?: boolean; className: string }) {
  return <Icon className={className} strokeWidth={1.75} style={storm ? { color: 'var(--color-qe-navy)', fill: 'var(--color-qe-bolt)' } : undefined} aria-hidden="true" />
}

export default function ExitPage() {
  const { t, lang } = useT()
  const days = t('exit.days').split(',')
  const date = new Intl.DateTimeFormat(lang === 'om' ? 'om-ET' : lang === 'am' ? 'am-ET' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())

  return (
    <div className="min-h-dvh bg-qe-sky font-sans text-qe-text">
      <main className="mx-auto flex min-h-dvh max-w-md flex-col">
        <section aria-labelledby="qe-city" className="flex flex-col gap-6 bg-gradient-to-b from-qe-ice to-qe-blue px-5 pb-10 pt-8 sm:rounded-b-[2rem]">
          <header className="flex flex-col gap-0.5">
            <h1 id="qe-city" className="text-2xl font-bold text-qe-navy">
              {t('exit.city')}
            </h1>
            <p className="text-sm font-medium">{date}</p>
          </header>

          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-7xl font-extrabold leading-none tracking-tight text-qe-navy tabular-nums">23°</span>
              <span className="mt-2 text-lg font-semibold">{t('exit.desc')}</span>
              <span className="text-sm font-medium tabular-nums">
                {t('exit.high')} 24° · {t('exit.low')} 13°
              </span>
            </div>
            <CloudSun className="size-28 shrink-0 text-card drop-shadow-[0_6px_14px_rgb(7_89_135/0.35)]" strokeWidth={1.5} aria-hidden="true" />
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-qe-navy">{t('exit.hourly')}</h2>
            <ol className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
              {HOURS.map((h, i) => (
                <li key={h.h} className="flex min-w-[4.5rem] flex-col items-center gap-2 rounded-2xl border border-qe-border/70 bg-card/45 px-3 py-3 backdrop-blur-sm">
                  <span className="text-xs font-semibold">{i === 0 ? t('exit.now') : h.h}</span>
                  <WeatherIcon icon={h.icon} storm={h.storm} className="size-7 text-qe-navy" />
                  <span className="font-bold text-qe-navy tabular-nums">{h.temp}°</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="qe-week" className="-mt-5 flex flex-1 flex-col gap-6 rounded-t-[2rem] bg-card px-5 pb-8 pt-7 sm:mb-6 sm:rounded-b-[2rem]">
          <div className="flex flex-col gap-3">
            <h2 id="qe-week" className="text-sm font-bold uppercase tracking-wider text-qe-navy">
              {t('exit.week')}
            </h2>
            <ul className="flex flex-col divide-y divide-qe-border">
              {WEEK.map((d, i) => {
                const left = ((d.lo - RANGE.min) / (RANGE.max - RANGE.min)) * 100
                const width = ((d.hi - d.lo) / (RANGE.max - RANGE.min)) * 100
                return (
                  <li key={i} className="flex items-center gap-3 py-3">
                    <span className="w-14 shrink-0 font-semibold">{i === 0 ? t('exit.today') : days[i]}</span>
                    <WeatherIcon icon={d.icon} storm={d.storm} className="size-6 shrink-0 text-qe-ocean" />
                    <span className="sr-only">{d.storm ? t('exit.storm') : ''}</span>
                    <span className="w-8 shrink-0 text-right text-sm tabular-nums">{d.lo}°</span>
                    <span className="relative h-1.5 flex-1 rounded-full bg-qe-border" aria-hidden="true">
                      <span className="absolute inset-y-0 rounded-full bg-gradient-to-r from-qe-cyan to-qe-ocean" style={{ left: `${left}%`, width: `${width}%` }} />
                    </span>
                    <span className="w-8 shrink-0 font-bold text-qe-navy tabular-nums">{d.hi}°</span>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-qe-navy">{t('exit.details')}</h2>
            <dl className="grid grid-cols-2 gap-3">
              {[
                { icon: Thermometer, label: t('exit.feels'), value: '22°' },
                { icon: Droplets, label: t('exit.humidity'), value: '58%' },
                { icon: Wind, label: t('exit.wind'), value: '12 km/h' },
                { icon: Gauge, label: t('exit.uv'), value: `5 · ${t('exit.uvModerate')}` },
              ].map((d) => (
                <div key={d.label} className="flex flex-col gap-1 rounded-2xl border border-qe-border bg-qe-ice/30 p-4">
                  <dt className="flex items-center gap-1.5 text-xs font-semibold">
                    <d.icon className="size-4 text-qe-ocean" aria-hidden="true" />
                    {d.label}
                  </dt>
                  <dd className="text-lg font-bold text-qe-navy">{d.value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm">
              {t('exit.rain')}: <strong className="text-qe-navy">40%</strong>
            </p>
          </div>

          <div className="mt-auto flex items-center justify-between gap-3 pt-2 text-xs">
            <span>{t('exit.updated')}</span>
            <Link href="/" className="inline-flex min-h-11 items-center px-2 font-semibold text-qe-text underline underline-offset-4">
              {t('exit.back')}
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
