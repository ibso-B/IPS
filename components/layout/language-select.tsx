'use client'

import { Globe } from 'lucide-react'
import { announce } from '@/lib/a11y'
import { cn } from '@/lib/utils'
import { LANGS, setLang, useT } from '@/lib/i18n'
import type { Lang } from '@/types'

export function LanguageSelect({ className }: { className?: string }) {
  const { t, lang } = useT()
  return (
    <label className={cn('relative flex items-center', className)}>
      <span className="sr-only">{t('nav.language')}</span>
      <Globe className="pointer-events-none absolute left-2.5 size-4 text-muted-foreground" aria-hidden="true" />
      <select
        value={lang}
        onChange={(e) => {
          const next = e.target.value as Lang
          setLang(next)
          announce(LANGS.find((l) => l.code === next)?.native ?? next)
        }}
        className="min-h-11 appearance-none rounded-xl border border-input bg-card py-1 pl-8 pr-3 text-sm font-semibold"
      >
        {LANGS.map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>
            {l.native}
          </option>
        ))}
      </select>
    </label>
  )
}
