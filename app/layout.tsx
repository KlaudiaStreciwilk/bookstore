import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import { Cinzel, Cormorant_Garamond, Lora } from 'next/font/google'
import { FavoritesProvider } from '@/components/dostawcy/favorites-provider'
import { getCurrentUser } from '@/lib/logowanie/session'
import { MotionProvider } from '@/components/animacje/motion-provider'
import { FontSizeControls } from '@/components/uklad/font-size-controls'
import { ToastProvider } from '@/components/dostawcy/toast-provider'
import { fontScaleInitScript } from '@/lib/wyglad/font-scale'
import { getFavoriteIds } from '@/lib/panel/data'
import { themeInitScript } from '@/lib/wyglad/theme'
import './globals.css'

// Dark academia type: Cormorant for display, Lora for reading, Cinzel for engraved labels.
const display = Cormorant_Garamond({ subsets: ['latin', 'latin-ext'], weight: ['500', '600', '700'], style: ['normal', 'italic'], variable: '--font-display' })
const body = Lora({ subsets: ['latin', 'latin-ext'], style: ['normal', 'italic'], variable: '--font-body' })
const engraved = Cinzel({ subsets: ['latin', 'latin-ext'], weight: ['500', '600', '700'], variable: '--font-engraved' })

export const metadata: Metadata = {
  title: 'Książkarnia — historie, które zostają',
  description: 'Odkrywaj starannie wybrane książki, nowe światy i niezapomniane głosy. Znajdź swoją następną ulubioną lekturę z Książkarnią.',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4ecdc' },
    { media: '(prefers-color-scheme: dark)', color: '#16100b' },
  ],
}

export default async function RootLayout({
  children,
  modal,
}: Readonly<{
  children: React.ReactNode
  /** Parallel route slot: the opened book shown over the current page. */
  modal: React.ReactNode
}>) {
  // Set by proxy.ts: the inline theme script must carry it to pass the Content Security Policy.
  const nonce = (await headers()).get('x-nonce') ?? undefined
  const user = await getCurrentUser()
  const favorites = user ? await getFavoriteIds(user.id) : []

  return (
    <html lang="pl" suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeInitScript + fontScaleInitScript }} />
      </head>
      <body className={`antialiased ${display.variable} ${body.variable} ${engraved.variable}`}>
        <MotionProvider>
          <ToastProvider>
            <FavoritesProvider enabled={Boolean(user)} initialFavorites={favorites}>
              {children}
              {modal}
            </FavoritesProvider>
          </ToastProvider>
        </MotionProvider>
        <FontSizeControls />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
