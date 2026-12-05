'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Toaster } from 'sonner'
import { onAnnounce } from '@/lib/a11y'
import { useT } from '@/lib/i18n'
import { useDb } from '@/lib/mock-db'
import { useTheme } from '@/lib/theme'
import { SupabaseSync } from './supabase-sync'

function LiveRegion() {
  const [polite, setPolite] = useState('')
  const [assertive, setAssertive] = useState('')
  useEffect(
    () =>
      onAnnounce((message, politeness) => {
        const set = politeness === 'assertive' ? setAssertive : setPolite
        // Clearing first makes screen readers repeat identical consecutive messages.
        set('')
        window.setTimeout(() => set(message), 60)
      }),
    [],
  )
  return (
    <>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {polite}
      </div>
      <div className="sr-only" role="alert" aria-live="assertive" aria-atomic="true">
        {assertive}
      </div>
    </>
  )
}

export function Providers({ children }: { children: React.ReactNode }) {
  const { settings } = useDb()
  const { lang, appName, t } = useT()
  const path = usePathname()
  const onExit = path === '/exit'
  const { theme } = useTheme()

  useEffect(() => {
    const html = document.documentElement
    html.lang = lang
    html.classList.toggle('hc', settings.highContrast)
    html.classList.toggle('reduce-motion', settings.reduceMotion)
    html.style.setProperty('--text-scale', String(settings.textScale || 1))
    document.title = onExit ? t('exit.title') : settings.disguise ? appName : `DIMTS (ድምፅ)`
  }, [lang, settings, appName, onExit, t])

  return (
    <>
      <SupabaseSync />
      {children}
      <LiveRegion />
      {!onExit && <Toaster theme={theme} position="top-center" richColors closeButton toastOptions={{ className: 'font-sans' }} />}
    </>
  )
}
