'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { Info, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Card, Field } from '@/components/ui/kit'
import { login, normalizePhone, register, requestPasswordReset } from '@/lib/auth'
import { useT, type TKey } from '@/lib/i18n'

const PHONE_RE = /^0[79]\d{8}$/
export const validPhone = (p: string) => PHONE_RE.test(normalizePhone(p))
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const validEmail = (e: string) => e.length <= 254 && EMAIL_RE.test(e.trim())

function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-4">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-balance">{title}</h1>
        <p className="leading-relaxed text-muted-foreground">{subtitle}</p>
      </div>
      <Card className="p-6">{children}</Card>
    </div>
  )
}

function DemoNote({ k }: { k: TKey }) {
  const { t } = useT()
  return (
    <p className="flex items-start gap-2 rounded-xl bg-secondary p-3 text-sm leading-relaxed text-secondary-foreground">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {t(k)}
    </p>
  )
}

export function RegisterForm() {
  const { t } = useT()
  const router = useRouter()
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', consent: false })
  const [err, setErr] = useState<Record<string, TKey | null>>({})
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const n: Record<string, TKey | null> = {
      name: f.name.trim().length < 2 ? 'val.name' : null,
      email: !f.email.trim() ? 'val.required' : !validEmail(f.email) ? 'val.email' : null,
      phone: !f.phone ? 'val.required' : !validPhone(f.phone) ? 'val.phone' : null,
      password: f.password.length < 8 ? 'val.password' : null,
      consent: f.consent ? null : 'val.consent',
    }
    setErr(n)
    if (Object.values(n).some(Boolean)) return
    setBusy(true)
    const r = await register(f)
    setBusy(false)
    if (!r.ok) return setErr(r.error === 'emailExists' ? { email: 'auth.emailExists' } : { phone: 'auth.exists' })
    toast.success(t('auth.created'))
    router.push('/setup')
  }

  return (
    <Shell title={t('auth.registerTitle')} subtitle={t('auth.registerSubtitle')}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label={t('auth.fullName')} hint={t('auth.fullNameHint')} autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={err.name && t(err.name)} />
        <Field label={t('auth.email')} hint={t('auth.emailHint')} type="email" inputMode="email" autoComplete="email" maxLength={254} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={err.email && t(err.email)} />
        <Field label={t('auth.phone')} hint={t('auth.phoneHint')} type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} error={err.phone && t(err.phone)} />
        <Field label={t('auth.password')} hint={t('auth.passwordHint')} type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} error={err.password && t(err.password)} />
        <div className="flex flex-col gap-1">
          <label className="flex items-start gap-3 rounded-xl border border-input p-3">
            <input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-1 size-5 shrink-0 accent-[var(--primary)]" aria-invalid={!!err.consent} />
            <span className="text-sm leading-relaxed">{t('auth.consent')}</span>
          </label>
          {err.consent && <p className="text-sm font-medium text-emergency">{t(err.consent)}</p>}
        </div>
        <Button type="submit" size="lg" disabled={busy}>
          {busy && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
          {t('auth.createAccount')}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          {t('auth.haveAccount')}{' '}
          <Link href="/login" className="font-bold text-primary underline-offset-4 hover:underline">
            {t('auth.signIn')}
          </Link>
        </p>
      </form>
    </Shell>
  )
}

export function LoginForm() {
  const { t } = useT()
  const router = useRouter()
  const next = useSearchParams().get('next')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState<{ phone?: TKey | null; password?: TKey | null; form?: TKey | null }>({})
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const n = { phone: !phone ? ('val.required' as TKey) : !validPhone(phone) ? ('val.phone' as TKey) : null, password: !password ? ('val.required' as TKey) : null }
    setErr(n)
    if (n.phone || n.password) return
    setBusy(true)
    const r = await login(phone, password)
    setBusy(false)
    if (!r.ok) return setErr({ form: 'auth.invalid' })
    toast.success(t('auth.welcome', { name: r.name }))
    router.push(next?.startsWith('/') ? next : '/dashboard')
  }

  return (
    <Shell title={t('auth.loginTitle')} subtitle={t('auth.loginSubtitle')}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <DemoNote k="auth.demoNote" />
        {err.form && (
          <p role="alert" className="rounded-xl bg-emergency/10 p-3 text-sm font-semibold text-emergency">
            {t(err.form)}
          </p>
        )}
        <Field label={t('auth.phone')} hint={t('auth.phoneHint')} type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} error={err.phone && t(err.phone)} />
        <Field label={t('auth.password')} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={err.password && t(err.password)} />
        <Link href="/forgot-password" className="-mt-2 w-fit text-sm font-bold text-primary underline-offset-4 hover:underline">
          {t('auth.forgot')}
        </Link>
        <Button type="submit" size="lg" disabled={busy}>
          {busy && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
          {t('auth.signIn')}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          {t('auth.noAccount')}{' '}
          <Link href="/register" className="font-bold text-primary underline-offset-4 hover:underline">
            {t('nav.register')}
          </Link>
        </p>
      </form>
    </Shell>
  )
}

export function ForgotForm() {
  const { t } = useT()
  const [phone, setPhone] = useState('')
  const [err, setErr] = useState<TKey | null>(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const v = !phone ? 'val.required' : !validPhone(phone) ? 'val.phone' : null
    setErr(v)
    if (v) return
    setBusy(true)
    await requestPasswordReset(phone)
    setBusy(false)
    setSent(true)
  }
  return (
    <Shell title={t('auth.forgotTitle')} subtitle={t('auth.forgotSubtitle')}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {sent && (
          <p role="status" className="rounded-xl bg-safe/10 p-3 text-sm font-semibold text-safe">
            {t('auth.resetSent')}
          </p>
        )}
        <Field label={t('auth.phone')} hint={t('auth.phoneHint')} type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} error={err && t(err)} />
        <Button type="submit" size="lg" disabled={busy}>
          {busy && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
          {t('auth.sendReset')}
        </Button>
        <Link href="/login" className="text-center text-sm font-bold text-primary underline-offset-4 hover:underline">
          {t('common.back')}
        </Link>
      </form>
    </Shell>
  )
}
