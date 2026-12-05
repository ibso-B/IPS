import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Addis Ababa weather',
  description: 'Today’s weather and 7-day forecast for Addis Ababa.',
  robots: { index: false, follow: false },
}

export default function ExitLayout({ children }: { children: React.ReactNode }) {
  return children
}
