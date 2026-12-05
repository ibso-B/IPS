'use client'

import { Building2, Eye, Globe, HeartHandshake, Lock, MapPin, Smartphone } from 'lucide-react'
import { Card, LinkButton } from '@/components/ui/kit'
import { HeroSlideshow, type HeroSlide } from '@/components/layout/HeroSlideshow'
import { Reveal } from '@/components/layout/Reveal'
import { useT } from '@/lib/i18n'
import { useDb } from '@/lib/mock-db'

const HERO_SLIDES: HeroSlide[] = [
  { src: '/images/hero.png', alt: 'Three women walking together arm in arm on a sunny street' },
  { src: '/images/hero-2.png', alt: 'Women in a community gathering, talking and supporting one another' },
  { src: '/images/hero-3.png', alt: 'A woman speaking with a support worker in a calm, private setting' },
]

const STAGGER_MS = 60

export default function LandingPage() {
  const { t } = useT()
  const db = useDb()
  const authed = !!db.sessionUserId
  const features = [
    { icon: Eye, title: t('landing.featSos'), desc: t('landing.featSosDesc') },
    { icon: HeartHandshake, title: t('landing.featCommunity'), desc: t('landing.featCommunityDesc') },
    { icon: MapPin, title: t('landing.featServices'), desc: t('landing.featServicesDesc') },
    { icon: Lock, title: t('landing.featPrivacy'), desc: t('landing.featPrivacyDesc') },
    { icon: Globe, title: t('landing.featLanguage'), desc: t('landing.featLanguageDesc') },
    { icon: Smartphone, title: t('landing.featUssd'), desc: t('landing.featUssdDesc') },
  ]
  const steps = [
    { title: t('landing.how1Title'), desc: t('landing.how1Desc') },
    { title: t('landing.how2Title'), desc: t('landing.how2Desc') },
    { title: t('landing.how3Title'), desc: t('landing.how3Desc') },
  ]

  return (
    <div className="flex flex-col gap-20 md:gap-28">
      <section className="grid items-center gap-12 md:grid-cols-[1.15fr_1fr] md:gap-16">
        <div className="animate-rise flex flex-col gap-6">
          <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-balance sm:text-5xl lg:text-6xl">{t('landing.title')}</h1>
          <p className="max-w-[65ch] text-lg leading-relaxed text-muted-foreground text-pretty">{t('landing.subtitle')}</p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
            {authed ? (
              <LinkButton href="/dashboard" size="lg">
                {t('nav.dashboard')}
              </LinkButton>
            ) : (
              <>
                <LinkButton href="/register" size="lg">
                  {t('landing.start')}
                </LinkButton>
                <LinkButton href="/login" size="lg" variant="outline">
                  {t('landing.haveAccount')}
                </LinkButton>
              </>
            )}
            <LinkButton href="/ussd" size="lg" variant="ghost">
              <Smartphone className="size-5" aria-hidden="true" />
              {t('landing.tryUssd')}
            </LinkButton>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md">
          <HeroSlideshow slides={HERO_SLIDES} sizes="(min-width: 768px) 28rem, 100vw" />
          <div className="absolute bottom-4 -left-2 flex items-center gap-3 rounded-2xl bg-card p-3 pr-5 shadow-xl sm:-left-4 md:-left-10" aria-hidden="true">
            <span className="flex size-10 items-center justify-center rounded-full bg-safe text-safe-foreground">
              <HeartHandshake className="size-5" />
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-bold">{t('sos.helpComing')}</span>
              <span className="text-xs text-muted-foreground">{t('sos.eta', { min: 8 })}</span>
            </span>
          </div>
        </div>
      </section>

      <section aria-labelledby="how" className="flex flex-col gap-8">
        <Reveal as="h2" id="how" className="text-2xl font-extrabold tracking-tight text-balance md:text-3xl">
          {t('landing.howTitle')}
        </Reveal>
        <ol className="grid gap-4 md:grid-cols-3 md:gap-6">
          {steps.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * STAGGER_MS} className="flex">
              <div className="flex w-full flex-col gap-4 rounded-2xl bg-primary p-6 text-primary-foreground transition-transform duration-200 ease-out motion-safe:hover:-translate-y-1 md:p-7">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary-foreground text-lg font-extrabold text-primary">{i + 1}</span>
                <h3 className="text-lg font-bold leading-snug text-balance">{s.title}</h3>
                <p className="max-w-[65ch] leading-relaxed opacity-85 text-pretty">{s.desc}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      <section aria-labelledby="feat" className="flex flex-col gap-8">
        <Reveal as="h2" id="feat" className="text-2xl font-extrabold tracking-tight text-balance md:text-3xl">
          {t('landing.featTitle')}
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * STAGGER_MS} className="flex">
              <Card className="flex w-full flex-col gap-4 p-6 transition-[transform,border-color] duration-200 ease-out hover:border-input motion-safe:hover:-translate-y-1 md:p-7">
                <span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
                  <f.icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold leading-snug text-balance">{f.title}</h3>
                <p className="max-w-[65ch] leading-relaxed text-muted-foreground text-pretty">{f.desc}</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal as="section" className="flex flex-col items-start gap-6 rounded-3xl border border-border bg-card p-6 transition-colors duration-200 ease-out hover:border-input md:flex-row md:items-center md:justify-between md:p-8">
        <div className="flex items-start gap-4">
          <Building2 className="mt-1 size-6 shrink-0 text-primary" aria-hidden="true" />
          <div className="flex flex-col gap-1.5">
            <h2 className="text-xl font-bold text-balance">{t('landing.partnerTitle')}</h2>
            <p className="max-w-[65ch] leading-relaxed text-muted-foreground text-pretty">{t('landing.partnerDesc')}</p>
          </div>
        </div>
        <LinkButton href="/partner" variant="outline" className="shrink-0">
          {t('landing.partnerCta')}
        </LinkButton>
      </Reveal>
    </div>
  )
}
