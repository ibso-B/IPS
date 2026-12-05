'use client'

import { Suspense } from 'react'
import { AuthGuard } from '@/components/layout/auth-guard'
import { SosFlow } from '@/components/sos/sos-flow'

export default function Page() {
  return (
    <AuthGuard>
      <Suspense>
        <SosFlow />
      </Suspense>
    </AuthGuard>
  )
}
