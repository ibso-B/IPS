'use client'

import { currentUserId, supabase } from './supabase'

// Web push for helpers: lets an alert reach them when the site is closed.
// Android Chrome: works in the browser. iPhone: only after "Add to Home Screen" (iOS 16.4+).

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ''

export const pushSupported = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!PUBLIC_KEY

function keyBytes(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

/** Register the service worker early so a later subscribe is quick. */
export function registerServiceWorker() {
  if (pushSupported()) navigator.serviceWorker.register('/sw.js').catch(() => {})
}

/**
 * Ask for notification permission and save this phone's push subscription.
 * Call it straight from a tap (browsers only show the prompt after a user action).
 */
export async function enablePush(): Promise<'on' | 'denied' | 'unsupported' | 'error'> {
  if (!pushSupported()) return 'unsupported'
  const perm = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
  if (perm !== 'granted') return 'denied'
  try {
    const reg = await navigator.serviceWorker.register('/sw.js')
    await navigator.serviceWorker.ready
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUBLIC_KEY) }))
    const json = sub.toJSON()
    if (!(await currentUserId()) || !json.endpoint || !json.keys) return 'error'
    // The database function ties this phone to whoever is signed in now (phones can be shared).
    const { error } = await supabase.rpc('save_push_subscription', { p_endpoint: json.endpoint, p_p256dh: json.keys.p256dh, p_auth: json.keys.auth })
    return error ? 'error' : 'on'
  } catch {
    return 'error'
  }
}
