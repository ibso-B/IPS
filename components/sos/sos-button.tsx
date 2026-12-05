'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { NotebookPen } from 'lucide-react'
import { cn } from '@/lib/utils'
import { createDoubleTap } from '@/lib/doubleTap'
import { useT } from '@/lib/i18n'
import { ConfirmModal } from '@/components/ui/kit'

export function SosButton({ onActivate, size = 'lg' }: { onActivate: () => void; size?: 'lg' | 'md' }) {
  const { t, disguise } = useT()
  const [hint, setHint] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const activateRef = useRef(onActivate)
  useEffect(() => {
    activateRef.current = onActivate
  }, [onActivate])
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (hintTimer.current) clearTimeout(hintTimer.current)
  }, [])
  const tap = useMemo(
    () =>
      createDoubleTap(
        () => {
          setHint(false)
          activateRef.current()
        },
        () => {
          setHint(true)
          if (hintTimer.current) clearTimeout(hintTimer.current)
          hintTimer.current = setTimeout(() => setHint(false), 1200)
        },
      ),
    [],
  )

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex items-center justify-center">
        <button
          type="button"
          onClick={tap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              tap()
            }
          }}
          aria-label={`${t('sos.double')}. ${t('sos.single')}`}
          aria-describedby="sos-hint"
          className={cn(
            'relative flex select-none flex-col items-center justify-center rounded-full font-extrabold shadow-[0_20px_50px_-12px] ring-8 transition-transform active:scale-95',
            size === 'lg' ? 'size-52 md:size-60' : 'size-40',
            disguise ? 'bg-primary text-primary-foreground shadow-primary/50 ring-secondary' : 'bg-emergency text-emergency-foreground shadow-emergency/60 ring-emergency/15',
          )}
          style={{ touchAction: 'manipulation' }}
        >
          {disguise ? <NotebookPen className="size-14" aria-hidden="true" /> : <span className={size === 'lg' ? 'text-5xl tracking-wider' : 'text-4xl'}>SOS</span>}
          <span className="mt-1 px-6 text-center text-sm font-bold opacity-90">{disguise ? t('app.disguisedName') : t('sos.double')}</span>
        </button>
      </div>
      <p id="sos-hint" className="min-h-6 text-center text-sm font-semibold text-muted-foreground" aria-live="polite">
        {hint ? t('sos.tapAgain') : t('sos.single')}
      </p>
      <button type="button" onClick={() => setConfirm(true)} className="min-h-11 rounded-xl px-4 text-sm font-bold text-primary underline underline-offset-4">
        {t('dash.sosAlt')}
      </button>
      <ConfirmModal
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={onActivate}
        title={t('sos.accessibleTitle')}
        description={t('sos.accessibleDesc')}
        confirmLabel={t('sos.start')}
        variant="emergency"
      />
    </div>
  )
}
