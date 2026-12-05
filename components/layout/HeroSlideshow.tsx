'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { prefersReducedMotion } from './Reveal'

export type HeroSlide = { src: string; alt: string }

const INTERVAL_MS = 5000

export function HeroSlideshow({ slides, className, sizes }: { slides: HeroSlide[]; className?: string; sizes?: string }) {
  const [failed, setFailed] = useState<string[]>([])
  const available = slides.filter((s) => !failed.includes(s.src))
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [dotFocused, setDotFocused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [cycle, setCycle] = useState(0)

  const count = available.length
  const active = count ? index % count : 0
  const paused = hovered || dotFocused || reduced || count < 2

  useEffect(() => {
    setReduced(prefersReducedMotion())
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduced(prefersReducedMotion())
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (paused) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [paused, count, cycle])

  const goTo = (i: number) => {
    setIndex(i)
    setCycle((c) => c + 1)
  }

  return (
    <div className={cn('flex flex-col gap-4', className)} onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] shadow-2xl" aria-roledescription="carousel" aria-label="Photos">
        {available.map((slide, i) => (
          <Image
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            fill
            priority={i === 0}
            sizes={sizes}
            aria-hidden={i !== active}
            onError={() => setFailed((f) => (f.includes(slide.src) ? f : [...f, slide.src]))}
            className={cn('object-cover transition-opacity duration-[800ms] ease-out', i === active ? 'opacity-100' : 'opacity-0')}
          />
        ))}
      </div>
      <div className="flex h-6 items-center justify-end gap-1" onFocus={() => setDotFocused(true)} onBlur={() => setDotFocused(false)}>
        {count > 1 &&
          available.map((slide, i) => (
            <button
              key={slide.src}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show photo ${i + 1} of ${count}`}
              aria-current={i === active}
              className="group flex size-6 items-center justify-center rounded-full"
            >
              <span
                className={cn(
                  'block h-1.5 rounded-full transition-[width,background-color] duration-200 ease-out',
                  i === active ? 'w-5 bg-primary' : 'w-1.5 bg-input group-hover:bg-muted-foreground',
                )}
              />
            </button>
          ))}
      </div>
    </div>
  )
}
