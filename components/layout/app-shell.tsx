'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  BookOpen,
  Building2,
  FolderLock,
  HeartHandshake,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map,
  Menu,
  Mic,
  NotebookPen,
  Phone,
  Rocket,
  Settings,
  Shield,
  ShieldAlert,
  Smartphone,
  Users,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useT, type TKey } from '@/lib/i18n'
import { useFocusTrap } from '@/lib/a11y'
import { AccessibilityMenu } from '@/components/accessibility/a11y-menu'
import { LanguageSelect } from './language-select'
import { ThemeToggle } from './theme-toggle'
import { useDb } from '@/lib/mock-db'
import { logout } from '@/lib/auth'
import { LinkButton } from '@/components/ui/kit'

export function Logo({ compact = false }: { compact?: boolean }) {
  const { t, disguise } = useT()
  return (
    <Link href="/" className="flex items-center gap-3 rounded-xl" aria-label={disguise ? t('app.disguisedName') : 'DIMTS ድምፅ'}>
      {disguise ? (
        <span className="flex size-14 items-center justify-center rounded-xl bg-secondary text-primary">
          <NotebookPen className="size-6" aria-hidden="true" />
        </span>
      ) : (
        <Image src="/images/dimtse-logo.png" alt="" width={56} height={56} priority className="size-14 rounded-xl" />
      )}
      {!compact && (
        <span className="hidden flex-col leading-tight sm:flex">
          <span className="text-xl font-extrabold tracking-tight">{disguise ? t('app.disguisedName') : 'DIMTS'}</span>
          {!disguise && <span className="text-sm font-semibold text-muted-foreground">ድምፅ</span>}
        </span>
      )}
    </Link>
  )
}

export function quickExit() {
  window.location.replace('/exit')
}

export function QuickExit({ className }: { className?: string }) {
  const { t } = useT()
  return (
    <button
      type="button"
      onClick={quickExit}
      className={cn('inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-foreground bg-card px-3 text-sm font-bold text-foreground hover:bg-foreground hover:text-background', className)}
      title={t('nav.quickExitHint')}
    >
      <X className="size-4" aria-hidden="true" />
      {t('nav.quickExit')}
      <span className="sr-only">{t('nav.quickExitHint')}</span>
    </button>
  )
}

export { LanguageSelect }

type NavItem = { href: string; key: TKey; icon: React.ComponentType<{ className?: string }> }
const PRIMARY: NavItem[] = [
  { href: '/dashboard', key: 'nav.dashboard', icon: LayoutDashboard },
  { href: '/find-help', key: 'nav.findHelp', icon: Map },
  { href: '/community', key: 'nav.community', icon: HeartHandshake },
  { href: '/prevention', key: 'nav.prevention', icon: BookOpen },
]
const MORE: NavItem[] = [
  { href: '/sos', key: 'nav.sos', icon: ShieldAlert },
  { href: '/contacts', key: 'nav.contacts', icon: Users },
  { href: '/setup', key: 'nav.setup', icon: Shield },
  { href: '/record', key: 'nav.record', icon: Mic },
  { href: '/cases', key: 'nav.cases', icon: FolderLock },
  { href: '/ussd', key: 'nav.ussd', icon: Smartphone },
  { href: '/settings', key: 'nav.settings', icon: Settings },
  { href: '/privacy', key: 'nav.privacy', icon: Shield },
  { href: '/partner', key: 'nav.partner', icon: Building2 },
  { href: '/roadmap', key: 'nav.roadmap', icon: Rocket },
]

function useActive() {
  const path = usePathname()
  return (href: string) => path === href || path.startsWith(href + '/')
}

function Drawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT()
  const db = useDb()
  const isActive = useActive()
  const router = useRouter()
  const panelRef = useRef<HTMLElement>(null)
  useFocusTrap(panelRef, open)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={t('nav.menu')}>
      <button type="button" className="absolute inset-0 bg-foreground/40" onClick={onClose} aria-label={t('nav.closeMenu')} />
      <nav ref={panelRef} className="animate-rise absolute inset-y-0 left-0 flex w-[min(22rem,88vw)] flex-col gap-1 overflow-y-auto bg-card p-4 shadow-2xl">
        <div className="mb-2 flex items-center justify-between">
          <Logo />
          <button type="button" onClick={onClose} className="flex size-11 items-center justify-center rounded-xl hover:bg-muted" aria-label={t('nav.closeMenu')} autoFocus>
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <LanguageSelect className="mb-2 md:hidden" />
        {[...PRIMARY, ...MORE].map((n) => (
          <Link
            key={n.href}
            href={n.href}
            onClick={onClose}
            aria-current={isActive(n.href) ? 'page' : undefined}
            className={cn('flex min-h-12 items-center gap-3 rounded-xl px-3 font-semibold hover:bg-muted', isActive(n.href) && 'bg-secondary text-secondary-foreground')}
          >
            <n.icon className="size-5" aria-hidden="true" />
            {t(n.key)}
          </Link>
        ))}
        <div className="mt-auto border-t border-border pt-3">
          {db.sessionUserId ? (
            <button
              type="button"
              onClick={() => {
                logout()
                onClose()
                toast(t('auth.loggedOut'))
                router.push('/')
              }}
              className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 font-semibold hover:bg-muted"
            >
              <LogOut className="size-5" />
              {t('nav.logout')}
            </button>
          ) : (
            <Link href="/login" onClick={onClose} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-semibold hover:bg-muted">
              <LogIn className="size-5" />
              {t('nav.login')}
            </Link>
          )}
        </div>
      </nav>
    </div>
  )
}

function ActiveAlertBanner() {
  const db = useDb()
  const { t } = useT()
  const path = usePathname()
  const active = db.cases.find((c) => c.status === 'active' && c.ownedByMe)
  if (!active || path === '/sos') return null
  return (
    <Link href="/sos" className="flex min-h-11 items-center justify-center gap-2 bg-emergency px-4 text-sm font-bold text-emergency-foreground" role="status">
      <span className="size-2 rounded-full bg-emergency-foreground" aria-hidden="true" />
      {t('nav.alertActive')} · {active.code} · {t('nav.viewAlert')}
    </Link>
  )
}

/** Go back one page; if there is no history (opened from a link), go to the home page. */
function BackButton() {
  const { t } = useT()
  const router = useRouter()
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push('/'))}
      className="mb-4 -ml-2 flex min-h-11 items-center gap-2 rounded-xl px-2 font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <ArrowLeft className="size-5" aria-hidden="true" />
      {t('common.back')}
    </button>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useT()
  const db = useDb()
  const isActive = useActive()
  const [open, setOpen] = useState(false)
  const path = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (!db.hydrated || path === '/language' || path === '/exit') return
    // The language screen is the first page each time the app is opened (once per browser tab).
    const chosen = sessionStorage.getItem('dimts.langChosen') === '1'
    // Never delay SOS once a language was picked before.
    if (!db.settings.lang || (!chosen && !path.startsWith('/sos'))) router.replace(`/language?next=${encodeURIComponent(path)}`)
  }, [db.hydrated, db.settings.lang, path, router])

  if (path === '/language')
    return (
      <div className="flex min-h-dvh flex-col">
        <header className="mx-auto flex h-20 w-full max-w-6xl items-center px-4">
          <Logo />
          <div className="ml-auto">
            <QuickExit />
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    )

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">
        {t('nav.skip')}
      </a>
      <a href="/sos" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-14 focus:z-50 focus:rounded-lg focus:bg-emergency focus:px-4 focus:py-2 focus:text-emergency-foreground">
        {t('nav.skipSos')}
      </a>
      <ActiveAlertBanner />
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-6xl items-center gap-2 px-4 sm:gap-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-input bg-card hover:bg-muted"
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-label={t('nav.menuText')}
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <Logo />
          <div className="ml-auto flex items-center gap-2">
            <LanguageSelect className="hidden md:flex" />
            <AccessibilityMenu />
            <QuickExit />
            <ThemeToggle />
            {db.hydrated && !db.sessionUserId && path !== '/login' && path !== '/register' && (
              <>
                <LinkButton href="/login" variant="outline" size="md" className="hidden sm:inline-flex">
                  {t('nav.login')}
                </LinkButton>
                <LinkButton href="/register" size="md">
                  {t('landing.start')}
                </LinkButton>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-6 md:pt-10 lg:px-8">
        {path !== '/' && <BackButton />}
        <div key={path} className="animate-page-fade">
          {children}
        </div>
      </main>
      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-4 px-4 text-sm text-muted-foreground">
          {path !== '/' && (
            <p className="flex items-center gap-2 font-semibold text-foreground">
              <Phone className="size-4" aria-hidden="true" />
              {t('app.emergencyNumbers')}
            </p>
          )}
        </div>
      </footer>
      <Drawer open={open} onClose={() => setOpen(false)} />
    </div>
  )
}
