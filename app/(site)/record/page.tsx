'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { Loader2, Mic, Square } from 'lucide-react'
import { toast } from 'sonner'
import { AuthGuard } from '@/components/layout/auth-guard'
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/kit'
import { createStandaloneCase } from '@/lib/alerts'
import { useT } from '@/lib/i18n'
import { useDb } from '@/lib/mock-db'
import { playbackUrls, startRecording, stopActiveRecording, useRecorder } from '@/lib/recordings'

function fmt(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

function Record() {
  const { t } = useT()
  const db = useDb()
  const rec = useRecorder()
  const param = useSearchParams().get('case')
  const [agree, setAgree] = useState(false)
  const [askConsent, setAskConsent] = useState(false)
  const allowRecording = async () => {
    setAskConsent(false)
    try {
      const code = target || (await createStandaloneCase())
      setTarget(code)
      await startRecording(code)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }
  const declineRecording = () => {
    setAskConsent(false)
    toast(t('rec.denied'))
  }
  const [target, setTarget] = useState<string>(param ?? db.cases[0]?.code ?? '')
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (rec.status !== 'recording') return
    const i = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(i)
  }, [rec.status])
  const elapsed = rec.startedAt ? Math.max(0, Math.floor((now - rec.startedAt) / 1000)) : 0

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <PageHeader title={t('rec.title')} subtitle={t('rec.subtitle')} />
      <Modal open={askConsent} onClose={declineRecording} title={t('rec.permTitle')}>
        <p className="leading-relaxed text-muted-foreground">{t('rec.permBody')}</p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={declineRecording}>
            {t('rec.deny')}
          </Button>
          <Button onClick={allowRecording}>
            <Mic className="size-5" aria-hidden="true" />
            {t('rec.allow')}
          </Button>
        </div>
      </Modal>
      <Card className="flex flex-col gap-3">
        <h2 className="font-bold">{t('rec.consentTitle')}</h2>
        <ul className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
          <li>{t('rec.what')}</li>
          <li>{t('rec.who')}</li>
          <li>{t('rec.keep')}</li>
        </ul>
        <label className="flex items-start gap-3 rounded-xl border border-input p-3">
          <input type="checkbox" className="mt-1 size-5 accent-[var(--primary)]" checked={agree} onChange={(e) => setAgree(e.target.checked)} disabled={rec.status !== 'idle'} />
          <span className="font-semibold">{t('rec.agree')}</span>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t('rec.attach')}
          <select value={target} onChange={(e) => setTarget(e.target.value)} disabled={rec.status !== 'idle'} className="min-h-11 rounded-xl border border-input bg-card px-3 font-normal">
            <option value="">{t('rec.noCase')}</option>
            {db.cases.map((c) => (
              <option key={c.code} value={c.code}>{c.code} · {t(c.status === 'active' ? 'case.active' : 'case.closed')}</option>
            ))}
          </select>
        </label>
      </Card>

      <Card className="flex flex-col items-center gap-4 py-8">
        {rec.status === 'recording' ? (
          <>
            <p className="flex items-center gap-2 text-lg font-bold text-emergency" role="status">
              <span className="size-3 animate-pulse rounded-full bg-emergency" aria-hidden="true" />
              {t('rec.recording')} · {fmt(elapsed)}
            </p>
            {rec.simulated && <p className="text-center text-sm text-muted-foreground">{t('rec.simNote')}</p>}
            <Button size="lg" variant="emergency" onClick={() => stopActiveRecording().then((c) => c && toast.success(t('rec.saved', { code: c })))}>
              <Square className="size-5" aria-hidden="true" />
              {t('rec.stop')}
            </Button>
          </>
        ) : rec.status === 'uploading' ? (
          <p className="flex items-center gap-2 font-semibold" role="status">
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
            {t('rec.uploading')}
          </p>
        ) : (
          <Button
            size="lg"
            disabled={!agree}
            onClick={() => setAskConsent(true)}
          >
            <Mic className="size-5" aria-hidden="true" />
            {t('rec.start')}
          </Button>
        )}
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">{t('rec.list')}</h2>
        {db.recordings.length === 0 ? (
          <p className="text-muted-foreground">{t('rec.none')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {db.recordings.map((r) => (
              <li key={r.id}>
                <Card className="flex flex-col gap-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold">{r.fileName}</span>
                    <Badge tone={r.share === 'shared' ? 'safe' : 'brand'}>{r.share === 'shared' ? t('case.shared') : t('case.private')}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    <Link href={`/cases/${r.caseCode}`} className="font-semibold text-primary underline">{r.caseCode}</Link> · {fmt(r.durationSec)} · {new Date(r.createdAt).toLocaleString()}
                  </p>
                  {playbackUrls.get(r.id) ? <audio controls src={playbackUrls.get(r.id)} className="w-full" /> : <p className="text-xs text-muted-foreground">{t('rec.sessionOnly')}</p>}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default function Page() {
  return (
    <AuthGuard>
      <Suspense>
        <Record />
      </Suspense>
    </AuthGuard>
  )
}
