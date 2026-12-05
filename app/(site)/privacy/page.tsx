'use client'

import { Card, PageHeader } from '@/components/ui/kit'
import { useT, type TKey } from '@/lib/i18n'

const SECTIONS: [TKey, TKey][] = [
  ['priv.accountTitle', 'priv.accountDesc'],
  ['priv.locTitle', 'priv.locDesc'],
  ['priv.recTitle', 'priv.recDesc'],
  ['priv.shareTitle', 'priv.shareDesc'],
  ['priv.exitTitle', 'priv.exitDesc'],
]

export default function PrivacyPage() {
  const { t } = useT()
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <PageHeader title={t('priv.title')} subtitle={t('priv.intro')} />
      <Card className="flex flex-col gap-3 bg-secondary">
        <h2 className="font-bold text-secondary-foreground">{t('priv.storedTitle')}</h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 leading-relaxed text-secondary-foreground">
          {(['priv.s1', 'priv.s2', 'priv.s3', 'priv.s4', 'priv.s5', 'priv.s6'] as TKey[]).map((k) => <li key={k}>{t(k)}</li>)}
        </ul>
      </Card>
      {SECTIONS.map(([h, d]) => (
        <Card key={h} className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">{t(h)}</h2>
          <p className="leading-relaxed text-muted-foreground">{t(d)}</p>
        </Card>
      ))}
    </div>
  )
}
