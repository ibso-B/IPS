'use client'

import Link from 'next/link'
import { ArrowRight, FolderLock } from 'lucide-react'
import { AuthGuard } from '@/components/layout/auth-guard'
import { Badge, Card, EmptyState, PageHeader } from '@/components/ui/kit'
import { useT, type TKey } from '@/lib/i18n'
import { useDb } from '@/lib/mock-db'

function Cases() {
  const { t } = useT()
  const db = useDb()
  const mine = db.cases.filter((c) => c.ownedByMe)
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <PageHeader title={t('case.title')} subtitle={t('case.subtitle')} />
      {mine.length === 0 ? (
        <EmptyState icon={<FolderLock className="size-7" />} title={t('dash.noCases')} description={t('case.empty')} />
      ) : (
        <ul className="flex flex-col gap-3">
          {mine.map((c) => {
            const n = db.recordings.filter((r) => r.caseCode === c.code).length
            return (
              <li key={c.code}>
                <Link href={`/cases/${c.code}`} className="block rounded-2xl focus-visible:outline-offset-4">
                  <Card className="flex items-center gap-4 p-4 hover:border-ring">
                    <div className="flex flex-1 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-lg font-bold">{c.code}</span>
                        <Badge tone={c.status === 'active' ? 'danger' : 'neutral'}>{t(c.status === 'active' ? 'case.active' : 'case.closed')}</Badge>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {new Date(c.createdAt).toLocaleString()} · {t(`need.${c.need}` as TKey)} · {t('case.recordings', { n })}
                      </span>
                    </div>
                    <ArrowRight className="size-5 text-muted-foreground" aria-hidden="true" />
                  </Card>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default function Page() {
  return (
    <AuthGuard>
      <Cases />
    </AuthGuard>
  )
}
