'use client'

import { useEffect, type RefObject } from 'react'
import type { Lang } from '@/types'
import { getDb, updateDb } from './mock-db'

export const TEXT_STEPS = [0.875, 1, 1.125, 1.25, 1.375, 1.5]

export function stepTextSize(dir: -1 | 0 | 1) {
  updateDb((d) => {
    if (dir === 0) {
      d.settings.textScale = 1
      return
    }
    const current = d.settings.textScale
    const idx = TEXT_STEPS.reduce((best, v, i) => (Math.abs(v - current) < Math.abs(TEXT_STEPS[best] - current) ? i : best), 1)
    d.settings.textScale = TEXT_STEPS[Math.min(TEXT_STEPS.length - 1, Math.max(0, idx + dir))]
  })
}

export function resetAccessibility() {
  stopSpeaking()
  updateDb((d) => {
    d.settings.textScale = 1
    d.settings.highContrast = false
    d.settings.reduceMotion = false
    d.settings.voiceGuidance = false
  })
}

/* Screen-reader announcements. A single live region in <Providers> renders them. */
type Politeness = 'polite' | 'assertive'
type Listener = (message: string, politeness: Politeness) => void
const listeners = new Set<Listener>()

export function onAnnounce(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function announce(message: string, politeness: Politeness = 'polite') {
  listeners.forEach((l) => l(message, politeness))
  speak(message)
}

/* Optional voice guidance via the Web Speech API. Never required, never automatic. */
const VOICE_LANG: Record<Lang, string> = { am: 'am-ET', om: 'om-ET', en: 'en-US' }

export function voiceSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
}

export function hasVoiceFor(lang: Lang) {
  if (!voiceSupported()) return false
  const prefix = VOICE_LANG[lang].slice(0, 2)
  return window.speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith(prefix))
}

export function speak(text: string, { force = false }: { force?: boolean } = {}) {
  const { settings } = getDb()
  if ((!force && !settings.voiceGuidance) || !voiceSupported() || !text.trim()) return
  try {
    const synth = window.speechSynthesis
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text.slice(0, 1200))
    const lang = VOICE_LANG[settings.lang ?? 'en']
    u.lang = lang
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)))
    if (voice) u.voice = voice
    u.rate = 0.95
    synth.speak(u)
  } catch {}
}

export function stopSpeaking() {
  if (voiceSupported()) window.speechSynthesis.cancel()
}

export function readMainContent() {
  const main = document.getElementById('main')
  if (!main) return
  const text = (main.innerText || '').replace(/\s+/g, ' ').trim()
  speak(text, { force: true })
}

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

/** Keeps Tab / Shift+Tab inside `ref` while active and restores focus to the opener afterwards. */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    if (!active) return
    const opener = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      const node = ref.current
      if (e.key !== 'Tab' || !node) return
      const els = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0)
      if (!els.length) return
      const first = els[0]
      const last = els[els.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      } else if (!node.contains(document.activeElement)) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (opener?.isConnected) opener.focus()
    }
  }, [active, ref])
}
