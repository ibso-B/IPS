'use client'

import { useState } from 'react'
import { AlertTriangle, ChevronDown, HandHeart, Scale, ShieldCheck, Smartphone } from 'lucide-react'
import { LinkButton, PageHeader } from '@/components/ui/kit'
import { useT, type TKey } from '@/lib/i18n'
import { updateDb } from '@/lib/mock-db'
import { cn } from '@/lib/utils'

const TOPICS: { id: string; icon: typeof Scale; keys: TKey[] }[] = [
  { id: 'signs', icon: AlertTriangle, keys: ['prev.signsTitle', 'prev.signs1', 'prev.signs2', 'prev.signs3'] },
  { id: 'plan', icon: ShieldCheck, keys: ['prev.planTitle', 'prev.plan1', 'prev.plan2', 'prev.plan3'] },
  { id: 'help', icon: HandHeart, keys: ['prev.helpTitle', 'prev.help1', 'prev.help2', 'prev.help3'] },
  { id: 'digital', icon: Smartphone, keys: ['prev.digitalTitle', 'prev.digital1', 'prev.digital2', 'prev.digital3'] },
  { id: 'rights', icon: Scale, keys: ['prev.rightsTitle', 'prev.rights1', 'prev.rights2', 'prev.rights3'] },
]

export default function PreventionPage() {
  const { t } = useT()
  const [open, setOpen] = useState<string | null>('signs')
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <PageHeader title={t('prev.title')} subtitle={t('prev.subtitle')} />
      {TOPICS.map((tp) => {
        const [title, ...items] = tp.keys
        const isOpen = open === tp.id
        return (
          <section key={tp.id} className="overflow-hidden rounded-2xl border border-border bg-card">
            <h2>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`p-${tp.id}`}
                onClick={() => {
                  setOpen(isOpen ? null : tp.id)
                  if (tp.id === 'plan') updateDb((d) => void (d.readSafetyPlan = true))
                }}
                className="flex min-h-16 w-full items-center gap-4 px-5 text-left text-lg font-bold hover:bg-muted"
              >
                <tp.icon className="size-6 shrink-0 text-primary" aria-hidden="true" />
                <span className="flex-1">{t(title)}</span>
                <ChevronDown className={cn('size-5 transition-transform', isOpen && 'rotate-180')} aria-hidden="true" />
              </button>
            </h2>
            {isOpen && (
              <ul id={`p-${tp.id}`} className="flex flex-col gap-3 px-5 pb-5 pl-15">
                {items.map((k) => (
                  <li key={k} className="flex gap-3 leading-relaxed">
                    <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand-rose" aria-hidden="true" />
                    {t(k)}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
      <div className="flex flex-wrap gap-3 pt-2">
        <LinkButton href="/find-help">{t('nav.findHelp')}</LinkButton>
        <LinkButton href="/contacts" variant="outline">{t('nav.contacts')}</LinkButton>
      </div>
    </div>
  )
}
