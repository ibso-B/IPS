'use client'

import { useEffect, useState } from 'react'
import { AArrowDown, AArrowUp, RotateCcw, Square, Volume2 } from 'lucide-react'
import { Button, Switch } from '@/components/ui/kit'
import { announce, hasVoiceFor, readMainContent, resetAccessibility, stepTextSize, stopSpeaking, TEXT_STEPS, voiceSupported } from '@/lib/a11y'
import { useT } from '@/lib/i18n'
import { updateDb, useDb } from '@/lib/mock-db'
import type { Settings } from '@/types'

export function TextSizeControl() {
  const { t } = useT()
  const { settings } = useDb()
  const scale = settings.textScale || 1
  const pct = Math.round(scale * 100)
  const min = scale <= TEXT_STEPS[0]
  const max = scale >= TEXT_STEPS[TEXT_STEPS.length - 1]
  const change = (dir: -1 | 0 | 1) => {
    stepTextSize(dir)
    const next = dir === 0 ? 1 : TEXT_STEPS[Math.min(TEXT_STEPS.length - 1, Math.max(0, TEXT_STEPS.indexOf(scale) + dir))] ?? scale
    announce(t('a11y.textNow', { n: Math.round(next * 100) }))
  }
  return (
    <div role="group" aria-labelledby="a11y-text-label" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span id="a11y-text-label" className="font-semibold">
          {t('a11y.text')}
        </span>
        <output className="rounded-lg bg-muted px-2 py-0.5 text-sm font-bold tabular-nums" aria-label={t('a11y.textNow', { n: pct })}>
          {pct}%
        </output>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Button variant="outline" onClick={() => change(-1)} disabled={min} aria-label={t('a11y.smaller')}>
          <AArrowDown className="size-5" aria-hidden="true" />
          <span className="text-xs sm:text-sm">A−</span>
        </Button>
        <Button variant="outline" onClick={() => change(0)} disabled={scale === 1} aria-label={t('a11y.resetText')}>
          <RotateCcw className="size-4" aria-hidden="true" />
          <span className="text-xs sm:text-sm">100%</span>
        </Button>
        <Button variant="outline" onClick={() => change(1)} disabled={max} aria-label={t('a11y.larger')}>
          <AArrowUp className="size-5" aria-hidden="true" />
          <span className="text-xs sm:text-sm">A+</span>
        </Button>
      </div>
    </div>
  )
}

function useVoiceAvailability() {
  const { lang } = useT()
  const [state, setState] = useState({ supported: false, hasLang: true })
  useEffect(() => {
    if (!voiceSupported()) return
    const check = () => setState({ supported: true, hasLang: hasVoiceFor(lang) })
    check()
    window.speechSynthesis.addEventListener('voiceschanged', check)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', check)
  }, [lang])
  return state
}

export function AccessibilityToggles({ showMotion = true }: { showMotion?: boolean }) {
  const { t } = useT()
  const { settings } = useDb()
  const voice = useVoiceAvailability()
  const toggle = (key: keyof Pick<Settings, 'highContrast' | 'reduceMotion' | 'voiceGuidance'>, label: string) => (v: boolean) => {
    updateDb((d) => void (d.settings[key] = v))
    if (key === 'voiceGuidance' && !v) stopSpeaking()
    announce(t(v ? 'a11y.on' : 'a11y.off', { name: label }))
  }
  return (
    <div className="flex flex-col gap-5">
      <Switch checked={settings.highContrast} onChange={toggle('highContrast', t('a11y.contrast'))} label={t('a11y.contrast')} description={t('set.contrastDesc')} />
      {showMotion && <Switch checked={settings.reduceMotion} onChange={toggle('reduceMotion', t('set.motion'))} label={t('set.motion')} description={t('set.motionDesc')} />}
      <div className="flex flex-col gap-3">
        <Switch
          checked={settings.voiceGuidance && voice.supported}
          onChange={toggle('voiceGuidance', t('a11y.voice'))}
          label={t('a11y.voice')}
          description={voice.supported ? t('a11y.voiceDesc') : t('a11y.voiceUnsupported')}
          disabled={!voice.supported}
        />
        {voice.supported && settings.voiceGuidance && (
          <>
            {!voice.hasLang && <p className="rounded-xl bg-muted p-3 text-sm leading-relaxed text-muted-foreground">{t('a11y.voiceNoLang')}</p>}
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={readMainContent}>
                <Volume2 className="size-4" aria-hidden="true" />
                {t('a11y.readPage')}
              </Button>
              <Button variant="outline" onClick={stopSpeaking}>
                <Square className="size-4" aria-hidden="true" />
                {t('a11y.stop')}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function ResetAccessibilityButton({ className }: { className?: string }) {
  const { t } = useT()
  return (
    <Button
      variant="ghost"
      className={className}
      onClick={() => {
        resetAccessibility()
        announce(t('a11y.resetDone'))
      }}
    >
      <RotateCcw className="size-4" aria-hidden="true" />
      {t('a11y.reset')}
    </Button>
  )
}
