'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/kit'
import { dictionaries, LANGS, setLang, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import type { Lang } from '@/types'

function LanguageInner() {
  const { lang } = useT()
  const [pick, setPick] = useState<Lang>(lang)
  const router = useRouter()
  const next = useSearchParams().get('next')
  const d = dictionaries[pick]
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6 py-6">
      <div className="flex flex-col gap-2 text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary text-3xl font-extrabold text-primary-foreground">ድ</span>
        <h1 className="text-3xl font-extrabold text-balance">{d['lang.title']}</h1>
        <p className="leading-relaxed text-muted-foreground">{d['lang.subtitle']}</p>
      </div>
      <div role="radiogroup" aria-label={d['lang.title']} className="flex flex-col gap-3">
        {LANGS.map((l) => (
          <button
            key={l.code}
            type="button"
            role="radio"
            aria-checked={pick === l.code}
            onClick={() => setPick(l.code)}
            lang={l.code}
            className={cn(
              'flex min-h-16 items-center justify-between rounded-2xl border-2 bg-card px-5 text-left transition-colors',
              pick === l.code ? 'border-primary bg-secondary' : 'border-border hover:border-input',
            )}
          >
            <span className="flex flex-col">
              <span className="text-lg font-bold">{l.native}</span>
              {l.native !== l.label && <span className="text-sm text-muted-foreground">{l.label}</span>}
            </span>
            {pick === l.code && <Check className="size-6 text-primary" aria-hidden="true" />}
          </button>
        ))}
      </div>
      <Button
        size="lg"
        onClick={() => {
          setLang(pick)
          router.replace(next && next !== '/language' ? next : '/')
        }}
      >
        {d['lang.continue']}
      </Button>
    </div>
  )
}

export default function LanguagePage() {
  return (
    <Suspense>
      <LanguageInner />
    </Suspense>
  )
}
