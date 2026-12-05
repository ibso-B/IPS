'use client'

import { useState } from 'react'
import { Delete, Phone, X } from 'lucide-react'
import { PageHeader, SimBadge } from '@/components/ui/kit'
import { generateCaseCode } from '@/lib/caseCode'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Screen = { text: string; menu: boolean; end?: boolean }
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']

export default function UssdPage() {
  const { t } = useT()
  const [dial, setDial] = useState('')
  const [screen, setScreen] = useState<Screen | null>(null)
  const [reply, setReply] = useState('')

  const menu = (): Screen => ({ text: [t('ussd.welcome'), t('ussd.o1'), t('ussd.o2'), t('ussd.o3'), t('ussd.o4'), t('ussd.o5'), t('ussd.o6')].join('\n'), menu: true })
  const withBack = (s: string): Screen => ({ text: `${s}\n\n${t('ussd.back')}`, menu: false })

  const call = () => {
    if (dial.replace(/\s/g, '') === '*7799#') setScreen(menu())
    else setScreen({ text: t('ussd.unknownCode'), menu: false, end: true })
    setDial('')
  }

  const send = () => {
    if (!screen) return
    const v = reply.trim()
    setReply('')
    if (!screen.menu) return setScreen(v === '0' ? menu() : { ...screen })
    const map: Record<string, () => Screen> = {
      '1': () => withBack(t('ussd.emergency', { code: generateCaseCode() })),
      '2': () => withBack(t('ussd.medical')),
      '3': () => withBack(t('ussd.legal')),
      '4': () => withBack(t('ussd.shelter')),
      '5': () => withBack(t('ussd.safety')),
      '6': () => ({ text: t('ussd.exit'), menu: false, end: true }),
    }
    setScreen(map[v]?.() ?? { text: `${t('ussd.invalid')}\n\n${menu().text}`, menu: true })
  }

  const press = (k: string) => (screen && !screen.end ? setReply((r) => (r + k).slice(0, 3)) : setDial((d) => (d + k).slice(0, 12)))

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader title={t('ussd.title')} subtitle={t('ussd.subtitle')}>
        <SimBadge kind="demo" />
      </PageHeader>
      <div className="mx-auto w-full max-w-xs rounded-[2.5rem] bg-foreground p-4 shadow-2xl">
        <div className="flex min-h-72 flex-col justify-between rounded-2xl bg-[#c9d6b4] p-4 font-mono text-sm text-[#1d2615]" aria-live="polite">
          {screen ? (
            <>
              <pre className="whitespace-pre-wrap font-mono leading-relaxed">{screen.text}</pre>
              {!screen.end && (
                <label className="mt-3 flex flex-col gap-1">
                  <span className="text-xs">{t('ussd.input')}</span>
                  <input
                    value={reply}
                    onChange={(e) => setReply(e.target.value.replace(/\D/g, '').slice(0, 3))}
                    onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229 && send()}
                    inputMode="numeric"
                    className="min-h-10 rounded border border-[#1d2615]/40 bg-transparent px-2 text-base"
                    autoFocus
                  />
                </label>
              )}
            </>
          ) : (
            <>
              <p className="text-xs">{t('ussd.dialHint')}</p>
              <p className="break-all text-center text-3xl tracking-widest">{dial || ' '}</p>
            </>
          )}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {KEYS.map((k) => (
            <button key={k} type="button" onClick={() => press(k)} className="min-h-12 rounded-xl bg-background/10 text-xl font-bold text-background hover:bg-background/20">
              {k}
            </button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            aria-label={t('ussd.clear')}
            onClick={() => {
              if (screen?.end) setScreen(null)
              else if (screen) setReply((r) => r.slice(0, -1))
              else setDial((d) => d.slice(0, -1))
            }}
            className="flex min-h-12 items-center justify-center rounded-xl bg-background/10 text-background"
          >
            <Delete className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={screen && !screen.end ? t('ussd.send') : t('ussd.call')}
            onClick={() => (screen && !screen.end ? send() : screen?.end ? (setScreen(null), setDial('*7799#')) : call())}
            className="flex min-h-12 items-center justify-center rounded-xl bg-safe text-safe-foreground"
          >
            <Phone className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t('ussd.exit')}
            onClick={() => {
              setScreen(null)
              setDial('')
              setReply('')
            }}
            className={cn('flex min-h-12 items-center justify-center rounded-xl bg-emergency text-emergency-foreground')}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
