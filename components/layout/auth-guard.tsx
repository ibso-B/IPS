'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useDb } from '@/lib/mock-db'
import { Skeleton } from '@/components/ui/kit'

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const db = useDb()
  const router = useRouter()
  const path = usePathname()
  const authed = !!db.sessionUserId
  useEffect(() => {
    if (db.hydrated && !authed) router.replace(`/login?next=${encodeURIComponent(path)}`)
  }, [db.hydrated, authed, path, router])
  if (!db.hydrated || !authed)
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  return <>{children}</>
}

export function useCurrentUser() {
  const db = useDb()
  return db.users.find((u) => u.id === db.sessionUserId) ?? null
}
