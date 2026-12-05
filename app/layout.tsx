import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Manrope, Noto_Sans_Ethiopic } from 'next/font/google'
import Script from 'next/script'
import { Providers } from '@/components/providers'
import { themeInitScript } from '@/lib/theme'
import './globals.css'

const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope' })
const ethiopic = Noto_Sans_Ethiopic({ subsets: ['ethiopic'], variable: '--font-ethiopic', weight: ['400', '500', '600', '700', '800'] })

export const metadata: Metadata = {
  title: 'DIMTS (ድምፅ) — Help, one double-tap away',
  description:
    'DIMTS is a multilingual Ethiopian platform for women and girls to alert trusted contacts and nearby community members, and find medical, legal and shelter services.',
  generator: 'v0.app',
}

export const viewport: Viewport = {
  themeColor: '#8f2947',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${manrope.variable} ${ethiopic.variable} bg-background`} suppressHydrationWarning>
      <body className="antialiased">
        <Script id="dimts-theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        <Providers>{children}</Providers>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
