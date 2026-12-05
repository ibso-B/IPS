'use client'

import { useEffect, useRef, useState } from 'react'
import { Ear, EarOff } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui/kit'
import { useT } from '@/lib/i18n'
import { speechSupported, startSoundTrigger } from '@/lib/soundTrigger'

export function SoundTrigger({ onTrigger }: { onTrigger: () => void }) {
  const { t, lang } = useT()
  const [on, setOn] = useState(false)
  const [level, setLevel] = useState(0)
  const [err, setErr] = useState(false)
  const stopRef = useRef<null | (() => void)>(null)
  const trig = useRef(onTrigger)
  trig.current = onTrigger

  const stop = () => {
    stopRef.current?.()
    stopRef.current = null
    setOn(false)
    setLevel(0)
  }
  useEffect(() => () => stopRef.current?.(), [])

  const start = async () => {
    setErr(false)
    try {
      stopRef.current = await startSoundTrigger({
        onLevel: setLevel,
        onTrigger: () => {
          stop()
          trig.current()
        },
        lang: lang === 'am' ? 'am-ET' : lang === 'om' ? 'om-ET' : 'en-US',
      })
      setOn(true)
    } catch {
      setErr(true)
    }
  }

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">{t('sos.soundTitle')}</h2>
        <Badge tone={on ? 'danger' : 'neutral'}>{on ? t('common.on') : t('common.off')}</Badge>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">{t('sos.soundDesc')}</p>
      {on && (
        <>
          <p className="flex items-center gap-2 text-sm font-semibold text-emergency" role="status">
            <span className="size-2.5 animate-pulse rounded-full bg-emergency" aria-hidden="true" />
            {t('sos.soundListening')}
          </p>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold text-muted-foreground">{t('sos.soundLevel')}</span>
            <div className="h-3 overflow-hidden rounded-full bg-muted" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level * 100)} aria-label={t('sos.soundLevel')}>
              <div className="h-full rounded-full bg-primary transition-[width] duration-75" style={{ width: `${level * 100}%` }} />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{speechSupported() ? t('sos.speechOn') : t('sos.speechOff')}</p>
        </>
      )}
      {err && <p className="text-sm font-semibold text-emergency">{t('sos.micBlocked')}</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant={on ? 'outline' : 'secondary'} size="sm" onClick={on ? stop : start}>
          {on ? <EarOff className="size-4" aria-hidden="true" /> : <Ear className="size-4" aria-hidden="true" />}
          {on ? t('sos.soundStop') : t('sos.soundStart')}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            stop()
            onTrigger()
          }}
        >
          {t('sos.soundShout')}
        </Button>
      </div>
    </Card>
  )
}
