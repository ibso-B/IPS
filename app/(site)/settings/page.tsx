'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Card, ConfirmModal, PageHeader, Switch } from '@/components/ui/kit'
import { logout } from '@/lib/auth'
import { LANGS, setLang, useT } from '@/lib/i18n'
import { resetDb, updateDb, useDb } from '@/lib/mock-db'
import { cn } from '@/lib/utils'
import { AccessibilityToggles, ResetAccessibilityButton, TextSizeControl } from '@/components/accessibility/controls'
import type { Settings } from '@/types'

export default function SettingsPage() {
  const { t, lang } = useT()
  const db = useDb()
  const router = useRouter()
  const [reset, setReset] = useState(false)
  const user = db.users.find((u) => u.id === db.sessionUserId)
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => {
    updateDb((d) => void (d.settings[k] = v))
    toast.success(t('set.saved'))
  }
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <PageHeader title={t('set.title')} />
      <Card className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-semibold">{t('set.language')}</legend>
          <div className="grid grid-cols-3 gap-2">
            {LANGS.map((l) => (
              <button key={l.code} type="button" lang={l.code} aria-pressed={lang === l.code} onClick={() => setLang(l.code)} className={cn('min-h-12 rounded-xl border-2 font-semibold', lang === l.code ? 'border-primary bg-secondary' : 'border-border')}>
                {l.native}
              </button>
            ))}
          </div>
        </fieldset>
        <TextSizeControl />
        <AccessibilityToggles />
        <Switch checked={db.settings.disguise} onChange={(v) => set('disguise', v)} label={t('set.disguise')} description={t('set.disguiseDesc')} />
        <ResetAccessibilityButton className="self-start" />
      </Card>
      <Card className="flex flex-col gap-3">
        <h2 className="font-bold">{t('set.account')}</h2>
        {user && <p className="text-muted-foreground">{t('set.signedInAs', { name: user.name })}</p>}
        <div className="flex flex-wrap gap-2">
          {user && (
            <Button variant="outline" onClick={() => { logout(); router.push('/') }}>
              <LogOut className="size-4" aria-hidden="true" />
              {t('nav.logout')}
            </Button>
          )}
          <Button variant="ghost" onClick={() => setReset(true)}>
            <RotateCcw className="size-4" aria-hidden="true" />
            {t('set.reset')}
          </Button>
        </div>
      </Card>
      <ConfirmModal
        open={reset}
        onClose={() => setReset(false)}
        onConfirm={async () => {
          await logout()
          resetDb()
          toast(t('set.resetDone'))
          router.push('/language')
        }}
        title={t('set.resetTitle')}
        description={t('set.resetDesc')}
        confirmLabel={t('set.reset')}
        variant="emergency"
      />
    </div>
  )
}
