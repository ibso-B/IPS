'use client'

import { use, useState } from 'react'
import { Check, Loader2, Minus, Send, X } from 'lucide-react'
import { toast } from 'sonner'
import { AuthGuard } from '@/components/layout/auth-guard'
import { CodeChip } from '@/components/sos/sos-flow'
import { Badge, Button, Card, EmptyState, LinkButton, Modal, PageHeader, SimBadge } from '@/components/ui/kit'
import { useT, type TKey } from '@/lib/i18n'
import { useDb } from '@/lib/mock-db'
import { playbackUrls, shareWithPolice } from '@/lib/recordings'
import type { Recording } from '@/types'

function CaseDetail({ code }: { code: string }) {
  const { t } = useT()
  const db = useDb()
  const c = db.cases.find((x) => x.code === code)
  const recs = db.recordings.filter((r) => r.caseCode === code)
  const [sharing, setSharing] = useState<Recording | null>(null)
  if (!c)
    return (
      <EmptyState icon={<X className="size-7" />} title={t('case.notFound')}>
        <LinkButton href="/cases" variant="outline">{t('common.back')}</LinkButton>
      </EmptyState>
    )
  const timeline = [
    { k: 'case.tlCreated' as TKey, at: c.createdAt },
    c.acceptedAt && { k: 'case.tlAccepted' as TKey, at: c.acceptedAt },
    c.closedAt && { k: 'case.tlClosed' as TKey, at: c.closedAt },
  ].filter(Boolean) as { k: TKey; at: number }[]
  const access = [
    { who: 'case.accYou', rule: 'case.canAccess', icon: Check, tone: 'safe' },
    { who: 'case.accPolice', rule: 'case.approvedOnly', icon: Minus, tone: 'brand' },
    { who: 'case.accCommunity', rule: 'case.never', icon: X, tone: 'danger' },
    { who: 'case.accPartner', rule: 'case.never', icon: X, tone: 'danger' },
  ] as const

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <PageHeader title={t('case.details')}>
        <CodeChip code={c.code} big />
      </PageHeader>
      <Card className="grid gap-4 sm:grid-cols-4">
        <Info label={t('dash.status')} value={<Badge tone={c.status === 'active' ? 'danger' : 'neutral'}>{t(c.status === 'active' ? 'case.active' : 'case.closed')}</Badge>} />
        <Info label={t('case.created')} value={new Date(c.createdAt).toLocaleString()} />
        <Info label={t('case.need')} value={t(`need.${c.need}` as TKey)} />
        <Info label={t('case.region')} value={c.region} />
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="font-bold">{t('case.timeline')}</h2>
        <ol className="flex flex-col gap-3 border-l-2 border-border pl-4">
          {timeline.map((e) => (
            <li key={e.k} className="relative">
              <span className="absolute -left-[1.4rem] top-1.5 size-3 rounded-full bg-primary" aria-hidden="true" />
              <span className="font-semibold">{t(e.k)}</span> <span className="text-sm text-muted-foreground">{new Date(e.at).toLocaleTimeString()}</span>
            </li>
          ))}
        </ol>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="font-bold">{t('rec.list')}</h2>
        {recs.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-muted-foreground">{t('rec.none')}</p>
            <LinkButton href={`/record?case=${c.code}`} variant="outline" size="sm">{t('sos.record')}</LinkButton>
          </div>
        ) : (
          recs.map((r) => (
            <div key={r.id} className="flex flex-col gap-3 rounded-xl bg-muted p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold">{r.fileName}</span>
                <Badge tone={r.share === 'shared' ? 'safe' : 'brand'}>{r.share === 'shared' ? t('case.shared') : r.share === 'pending' ? t('case.sharing') : t('case.private')}</Badge>
              </div>
              {playbackUrls.get(r.id) ? <audio controls src={playbackUrls.get(r.id)} className="w-full" /> : <p className="text-xs text-muted-foreground">{t('rec.sessionOnly')}</p>}
              {r.share === 'private' && (
                <Button variant="outline" size="sm" className="self-start" onClick={() => setSharing(r)}>
                  <Send className="size-4" aria-hidden="true" />
                  {t('case.share')}
                </Button>
              )}
              {r.share === 'pending' && <p className="flex items-center gap-2 text-sm"><Loader2 className="size-4 animate-spin" aria-hidden="true" />{t('case.sharing')}</p>}
              {r.share === 'shared' && <p className="flex items-center gap-2 text-sm text-muted-foreground"><SimBadge />{t('case.sharedNote')}</p>}
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t('case.history')}</p>
                <ul className="mt-1 flex flex-col gap-0.5 text-sm">
                  {r.history.map((h, i) => (
                    <li key={i}>{new Date(h.at).toLocaleTimeString()} — {t(`case.ev.${h.event}` as TKey)}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))
        )}
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="font-bold">{t('case.accessTitle')}</h2>
        <ul className="flex flex-col divide-y divide-border">
          {access.map((a) => (
            <li key={a.who} className="flex items-center justify-between gap-3 py-2.5">
              <span className="font-semibold">{t(a.who)}</span>
              <Badge tone={a.tone}><a.icon className="size-3" aria-hidden="true" />{t(a.rule)}</Badge>
            </li>
          ))}
        </ul>
        <p className="text-xs leading-relaxed text-muted-foreground">{t('case.frontendNote')}</p>
      </Card>

      <Modal open={!!sharing} onClose={() => setSharing(null)} title={t('case.shareTitle')}>
        <p className="leading-relaxed">{t('case.shareWhat', { code: c.code })}</p>
        <p className="text-sm text-muted-foreground">{t('case.shareTo')}</p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setSharing(null)}>{t('common.cancel')}</Button>
          <Button
            onClick={() => {
              if (sharing) shareWithPolice(sharing.id)
              setSharing(null)
              toast(t('case.sharing'))
            }}
          >
            {t('case.shareConfirm')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  )
}

export default function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params)
  return (
    <AuthGuard>
      <CaseDetail code={decodeURIComponent(code)} />
    </AuthGuard>
  )
}
