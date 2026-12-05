'use client'

import { useEffect } from 'react'
import { resumeActiveAlert } from '@/lib/alerts'
import { startCommunity, stopCommunity } from '@/lib/community'
import { useDb } from '@/lib/mock-db'
import { initSync } from '@/lib/sync'
import { registerServiceWorker } from '@/lib/push'

/** Connects the app to Supabase once, and runs helper location sharing while "available" is on. */
export function SupabaseSync() {
  const { sessionUserId, community } = useDb()

  useEffect(() => {
    initSync()
    resumeActiveAlert()
    registerServiceWorker()
  }, [])

  useEffect(() => {
    if (!sessionUserId || !community.available) return
    startCommunity()
    return () => stopCommunity()
  }, [sessionUserId, community.available])

  return null
}
