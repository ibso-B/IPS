import type { MetadataRoute } from 'next'

// Lets people "Add to Home Screen" (needed for notifications on iPhone).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'DIMTS (ድምፅ)',
    short_name: 'DIMTS',
    description: 'Help, one double-tap away.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#8f2947',
    icons: [
      { src: '/images/dimtse-logo.png', sizes: '256x256', type: 'image/png', purpose: 'any' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  }
}
