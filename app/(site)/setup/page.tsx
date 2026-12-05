'use client'

import { useEffect, useState } from 'react'
import { Loader2, MapPin, Mic } from 'lucide-react'
import { AuthGuard } from '@/components/layout/auth-guard'
import { Badge, Button, Card, LinkButton, PageHeader } from '@/components/ui/kit'
import { useT, type TKey } from '@/lib/i18n'
import { useDb } from '@/lib/mock-db'
import { queryPermission, requestLocation, requestMic } from '@/lib/permissions'
import type { PermissionState } from '@/types'

function PermCard({ icon: Icon, title, desc, denied, state, onAllow }: { icon: typeof Mic; title: string; desc: string; denied: string; state: PermissionState; onAllow: () => Promise<unknown> }) {
  const { t } = useT()
  const [busy, setBusy] = useState(false)
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <div className="flex flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold">{title}</h2>
            <Badge tone={state === 'granted' ? 'safe' : state === 'denied' ? 'danger' : 'neutral'}>{t(`perm.${state}` as TKey)}</Badge>
          </div>
          <p className="leading-relaxed text-muted-foreground">{desc}</p>
        </div>
      </div>
      {(state === 'denied' || state === 'unsupported') && (
        <p role="status" className="rounded-xl bg-emergency/10 p-3 text-sm leading-relaxed text-emergency">
          {denied} {state === 'denied' && t('setup.blockedHelp')}
        </p>
      )}
      {state !== 'granted' && state !== 'unsupported' && (
        <Button
          className="self-start"
          variant={state === 'denied' ? 'outline' : 'primary'}
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            await onAllow()
            setBusy(false)
          }}
        >
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {state === 'denied' ? t('setup.recheck') : t('setup.allow')}
        </Button>
      )}
    </Card>
  )
}

function Setup() {
  const { t } = useT()
  const db = useDb()
  useEffect(() => {
    queryPermission('location')
    queryPermission('mic')
  }, [])
  const done = db.permissions.location !== 'unknown' && db.permissions.mic !== 'unknown'
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <PageHeader title={t('setup.title')} subtitle={t('setup.subtitle')} />
      <PermCard icon={MapPin} title={t('setup.locTitle')} desc={t('setup.locDesc')} denied={t('setup.locDenied')} state={db.permissions.location} onAllow={requestLocation} />
      <PermCard icon={Mic} title={t('setup.micTitle')} desc={t('setup.micDesc')} denied={t('setup.micDenied')} state={db.permissions.mic} onAllow={requestMic} />
      <p className="text-sm leading-relaxed text-muted-foreground">{t('setup.notGuarantee')}</p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <LinkButton href="/contacts" variant={done ? 'primary' : 'outline'} size="lg">
          {t('contacts.add')}
        </LinkButton>
        <LinkButton href="/dashboard" variant="ghost" size="lg">
          {t('setup.finish')}
        </LinkButton>
      </div>
    </div>
  )
}

export default function Page() {
  return (
    <AuthGuard>
      <Setup />
    </AuthGuard>
  )
}
