'use client'

import Link from 'next/link'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Accessibility, Settings, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n'
import { AccessibilityToggles, ResetAccessibilityButton, TextSizeControl } from './controls'
import { LanguageSelect } from '@/components/layout/language-select'

export function AccessibilityMenu() {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const titleId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const close = useCallback((restoreFocus = true) => {
    setOpen(false)
    if (restoreFocus) triggerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    panelRef.current?.querySelector<HTMLElement>('button, select, a')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node
      if (!panelRef.current?.contains(target) && !triggerRef.current?.contains(target)) close(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [open, close])

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls={panelId}
        title={t('a11y.open')}
        className={cn(
          'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-input bg-card px-2.5 text-sm font-semibold hover:bg-muted',
          open && 'border-primary bg-secondary text-secondary-foreground',
        )}
      >
        <Accessibility className="size-5" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">{t('a11y.open')}</span>
      </button>
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-labelledby={titleId}
          className="animate-rise fixed inset-x-2 top-[4.5rem] z-50 flex max-h-[calc(100dvh-6rem)] flex-col gap-5 overflow-y-auto rounded-2xl border border-border bg-popover p-5 text-popover-foreground shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 id={titleId} className="text-lg font-bold">
                {t('a11y.title')}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{t('a11y.desc')}</p>
            </div>
            <button type="button" onClick={() => close()} className="-m-1 flex size-11 shrink-0 items-center justify-center rounded-xl hover:bg-muted" aria-label={t('a11y.close')}>
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-semibold">{t('set.language')}</span>
            <LanguageSelect className="w-full [&_select]:w-full" />
          </div>
          <TextSizeControl />
          <AccessibilityToggles />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <ResetAccessibilityButton className="-ml-2" />
            <Link href="/settings" onClick={() => close(false)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-primary underline underline-offset-4">
              <Settings className="size-4" aria-hidden="true" />
              {t('a11y.allSettings')}
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
