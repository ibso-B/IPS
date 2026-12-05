'use client'

import { Card, PageHeader, SimBadge } from '@/components/ui/kit'
import { useT, type TKey } from '@/lib/i18n'

const ITEMS: [TKey, TKey][] = [
  ['road.delivery', 'road.deliveryDesc'],
  ['road.ussd', 'road.ussdDesc'],
  ['road.flag', 'road.flagDesc'],
  ['road.manage', 'road.manageDesc'],
  ['road.police', 'road.policeDesc'],
]

export default function RoadmapPage() {
  const { t } = useT()
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <PageHeader title={t('road.title')} subtitle={t('road.subtitle')} />
      {ITEMS.map(([h, d]) => (
        <Card key={h} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{t(h)}</h2>
            <SimBadge kind="future" />
          </div>
          <p className="leading-relaxed text-muted-foreground">{t(d)}</p>
        </Card>
      ))}
    </div>
  )
}
