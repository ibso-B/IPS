'use client'

import Link from 'next/link'
import { forwardRef, useEffect, useId, useRef, useState } from 'react'
import { Eye, EyeOff, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n'

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'emergency' | 'safe'
type Size = 'md' | 'lg' | 'sm'

export function btn(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-[color,background-color,border-color,transform] duration-200 ease-out motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0 disabled:pointer-events-none disabled:opacity-50 text-pretty text-center',
    size === 'md' && 'min-h-11 px-4 text-sm',
    size === 'lg' && 'min-h-14 px-6 text-base',
    size === 'sm' && 'min-h-9 px-3 text-sm',
    variant === 'primary' && 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm',
    variant === 'secondary' && 'bg-secondary text-secondary-foreground hover:bg-secondary/70',
    variant === 'outline' && 'border border-input bg-card text-foreground hover:bg-muted',
    variant === 'ghost' && 'text-foreground hover:bg-muted',
    variant === 'emergency' && 'bg-emergency text-emergency-foreground hover:bg-emergency/90 shadow-sm',
    variant === 'safe' && 'bg-safe text-safe-foreground hover:bg-safe/90 shadow-sm',
    className,
  )
}

export function Button({
  variant,
  size,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={btn(variant, size, className)} {...props} />
}

export function LinkButton({
  variant,
  size,
  className,
  ...props
}: React.ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={btn(variant, size, className)} {...props} />
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl border border-border bg-card p-5 text-card-foreground transition-colors duration-200 ease-out hover:border-input focus-within:border-input md:p-6 shadow-[0_1px_2px_rgb(36_27_29/0.05),0_10px_28px_-14px_rgb(36_27_29/0.18)]', className)} {...props} />
}

export function Badge({ tone = 'neutral', className, children }: { tone?: 'neutral' | 'brand' | 'sim' | 'safe' | 'danger' | 'future'; className?: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide',
        tone === 'neutral' && 'bg-muted text-muted-foreground',
        tone === 'brand' && 'bg-secondary text-secondary-foreground',
        tone === 'sim' && 'border border-dashed border-brand-rose text-primary',
        tone === 'safe' && 'bg-safe/15 text-safe',
        tone === 'danger' && 'bg-emergency/10 text-emergency',
        tone === 'future' && 'bg-foreground/10 text-foreground',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function SimBadge({ kind = 'simulated' }: { kind?: 'simulated' | 'demo' | 'future' }) {
  const { t } = useT()
  return <Badge tone={kind === 'future' ? 'future' : 'sim'}>{t(kind === 'demo' ? 'common.demo' : kind === 'future' ? 'common.future' : 'common.simulated')}</Badge>
}

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string | null }
export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field({ label, hint, error, className, type, ...props }, ref) {
  const id = useId()
  const { t } = useT()
  const [show, setShow] = useState(false)
  const isPw = type === 'password'
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          type={isPw && show ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={`${id}-desc`}
          className={cn(
            'min-h-12 w-full rounded-xl border border-input bg-card px-4 text-base outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-3 focus:ring-ring/25',
            error && 'border-emergency focus:border-emergency focus:ring-emergency/20',
            isPw && 'pr-12',
          )}
          {...props}
        />
        {isPw && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-1 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
            aria-label={show ? t('auth.hidePassword') : t('auth.showPassword')}
            aria-pressed={show}
          >
            {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        )}
      </div>
      <p id={`${id}-desc`} className={cn('text-sm', error ? 'font-medium text-emergency' : 'text-muted-foreground')} aria-live="polite">
        {error || hint}
      </p>
    </div>
  )
})

export function Switch({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; disabled?: boolean }) {
  const id = useId()
  const descId = useId()
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <span id={id} className="font-semibold">
          {label}
        </span>
        {description && (
          <span id={descId} className="text-sm leading-relaxed text-muted-foreground">
            {description}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        aria-describedby={description ? descId : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition-colors before:absolute before:-inset-2 before:content-[""] disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'border-primary bg-primary' : 'border-input bg-muted',
        )}
      >
        <span className={cn('inline-block size-6 rounded-full bg-card shadow transition-transform', checked ? 'translate-x-6' : 'translate-x-0.5')} />
      </button>
    </div>
  )
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const id = useId()
  const { t } = useT()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      openerRef.current = document.activeElement as HTMLElement | null
      d.showModal()
    }
    if (!open && d.open) d.close()
    if (!open && openerRef.current?.isConnected) {
      openerRef.current.focus()
      openerRef.current = null
    }
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-3xl bg-card p-0 text-card-foreground shadow-2xl"
    >
      {open && (
        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id={id} className="text-xl font-bold text-balance">
              {title}
            </h2>
            <button type="button" onClick={onClose} className="-m-2 flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-muted" aria-label={t('common.close')}>
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  variant = 'primary',
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description: string
  confirmLabel?: string
  variant?: Variant
}) {
  const { t } = useT()
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="leading-relaxed text-muted-foreground">{description}</p>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button
          variant={variant}
          onClick={() => {
            onConfirm()
            onClose()
          }}
        >
          {confirmLabel ?? t('common.confirm')}
        </Button>
      </div>
    </Modal>
  )
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 pb-6 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight text-balance md:text-3xl">{title}</h1>
        {subtitle && <p className="max-w-2xl leading-relaxed text-muted-foreground text-pretty">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

export function EmptyState({ icon, title, description, children }: { icon: React.ReactNode; title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-input bg-card/60 px-6 py-12 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary">{icon}</div>
      <p className="text-lg font-bold">{title}</p>
      {description && <p className="max-w-sm leading-relaxed text-muted-foreground">{description}</p>}
      {children}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-muted', className)} aria-hidden="true" />
}
