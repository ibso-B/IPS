'use client'

import { useCallback } from 'react'
import type { Lang } from '@/types'
import { useDb, updateDb } from '../mock-db'
import { am } from './am'
import { en, type TKey } from './en'
import { om } from './om'

export type { TKey }
export const dictionaries: Record<Lang, Record<TKey, string>> = { en, am, om }
export const LANGS: { code: Lang; label: string; native: string }[] = [
  { code: 'am', label: 'Amharic', native: 'አማርኛ' },
  { code: 'om', label: 'Afaan Oromoo', native: 'Afaan Oromoo' },
  { code: 'en', label: 'English', native: 'English' },
]

export function setLang(lang: Lang) {
  updateDb((d) => {
    d.settings.lang = lang
  })
}

export function useT() {
  const db = useDb()
  const lang: Lang = db.settings.lang ?? 'en'
  const disguise = db.settings.disguise
  const t = useCallback(
    (key: TKey, vars?: Record<string, string | number>) => {
      let s = dictionaries[lang][key] ?? en[key] ?? key
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v))
      return s
    },
    [lang],
  )
  const appName = disguise ? t('app.disguisedName') : t('app.name')
  return { t, lang, appName, disguise }
}
