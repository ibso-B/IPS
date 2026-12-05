'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback } from 'react'
import { ArrowRight, BookOpen, CheckCircle2, Circle, FolderLock, HeartHandshake, Map, MapPin, Mic, ShieldAlert, Smartphone, Users } from 'lucide-react'
import { AuthGuard, useCurrentUser } from '@/components/layout/auth-guard'
import { SosButton } from '@/components/sos/sos-button'
import { Badge, Card, LinkButton } from '@/components/ui/kit'
import { useT, type TKey } from '@/lib/i18n'
import { useDb } from '@/lib/mock-db'
import { cn } from '@/lib/utils'

function Dashboard() {
  const { t } = useT()
  const db = useDb()
  const user = useCurrentUser()
  const router = useRouter()
  const activate = useCallback(() => router.push('/sos?start=1'), [router])
  const active = db.cases.find((c) => c.status === 'active' && c.ownedByMe)
  const steps: { key: TKey; done: boolean; href: string }[] = [
    { key: 'dash.stepContacts', done: db.contacts.length > 0, href: '/contacts' },
    { key: 'dash.stepPermissions', done: db.permissions.location !== 'unknown' && db.permissions.mic !== 'unknown', href: '/setup' },
    { key: 'dash.stepAvailability', done: db.community.lastUpdated !== null || db.community.available, href: '/community' },
    { key: 'dash.stepPrevention', done: db.readSafetyPlan, href: '/prevention' },
  ]
  const done = steps.filter((s) => s.done).length
  const last = db.cases[0]

  const actions = [
    { href: '/find-help', icon: Map, label: t('nav.findHelp') },
    { href: '/contacts', icon: Users, label: t('nav.contacts') },
    { href: '/community', icon: HeartHandshake, label: t('nav.community') },
    { href: '/record', icon: Mic, label: t('nav.record') },
    { href: '/cases', icon: FolderLock, label: t('nav.cases') },
    { href: '/prevention', icon: BookOpen, label: t('nav.prevention') },
    { href: '/ussd', icon: Smartphone, label: t('nav.ussd') },
    { href: '/sos', icon: ShieldAlert, label: t('sos.soundTitle') },
  ]

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{t('dash.greeting', { name: user?.name ?? '' })}</h1>
        <p className="leading-relaxed text-muted-foreground">{t('dash.subtitle')}</p>
      </div>

      {active && (
        <Link href="/sos" className="flex items-center justify-between gap-4 rounded-2xl bg-emergency p-5 text-emergency-foreground">
          <span className="flex flex-col">
            <span className="text-lg font-bold">{t('dash.activeAlert')}</span>
            <span className="opacity-90">{t('dash.activeAlertDesc', { code: active.code })}</span>
          </span>
          <ArrowRight className="size-6 shrink-0" aria-hidden="true" />
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Card className="flex flex-col items-center gap-2 py-10">
          <SosButton onActivate={activate} />
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold">{t('dash.setupTitle')}</h2>
              <Badge tone={done === steps.length ? 'safe' : 'brand'}>{t('dash.setupProgress', { done, total: steps.length })}</Badge>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done} aria-label={t('dash.setupTitle')}>
              <div className="h-full rounded-full bg-safe transition-all" style={{ width: `${(done / steps.length) * 100}%` }} />
            </div>
            {done === steps.length ? (
              <p className="font-semibold text-safe">{t('dash.setupDone')}</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {steps.map((s) => (
                  <li key={s.key}>
                    <Link href={s.href} className="flex min-h-11 items-center gap-3 rounded-xl px-2 hover:bg-muted">
                      {s.done ? <CheckCircle2 className="size-5 text-safe" aria-hidden="true" /> : <Circle className="size-5 text-muted-foreground" aria-hidden="true" />}
                      <span className={cn('flex-1', s.done && 'text-muted-foreground line-through')}>{t(s.key)}</span>
                      {!s.done && <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="grid grid-cols-2 gap-4">
            <h2 className="col-span-2 text-lg font-bold">{t('dash.status')}</h2>
            <Stat icon={Users} label={t('nav.contacts')} value={t('dash.contactsCount', { n: db.contacts.length })} />
            <Stat icon={MapPin} label={t('dash.location')} value={t(`perm.${db.permissions.location}` as TKey)} />
            <Stat icon={HeartHandshake} label={t('nav.community')} value={db.community.available ? t('dash.availableOn') : t('dash.availableOff')} />
            <Stat icon={FolderLock} label={t('dash.lastCase')} value={last ? `${last.code} · ${t(last.status === 'active' ? 'case.active' : 'case.closed')}` : t('dash.noCases')} />
          </Card>
        </div>
      </div>

      <section className="flex flex-col gap-4" aria-labelledby="qa">
        <h2 id="qa" className="text-lg font-bold">
          {t('dash.quick')}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {actions.map((a) => (
            <Link key={a.href + a.label} href={a.href} className="flex min-h-24 flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4 font-semibold hover:border-ring">
              <a.icon className="size-6 text-primary" aria-hidden="true" />
              {a.label}
            </Link>
          ))}
        </div>
      </section>
      <LinkButton href="/settings" variant="ghost" className="self-start">
        {t('nav.settings')}
      </LinkButton>
    </div>
  )
}

function Stat({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
        <Icon className="size-3.5" aria-hidden="true" />
        {label}
      </span>
      <span className="font-semibold">{value}</span>
    </div>
  )
}

export default function Page() {
  return (
    <AuthGuard>
      <Dashboard />
    </AuthGuard>
  )
}
