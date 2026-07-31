import type { Metadata } from 'next'
import { IBM_Plex_Mono } from 'next/font/google'
import './globals.css'

const mono = IBM_Plex_Mono({
  weight: ['400', '500'],
  subsets: ['latin', 'cyrillic'],
  variable: '--font-mono',
})

export const metadata: Metadata = {
  title: 'CRYO',
  description: 'Демо WebGL-лендинга: ледяная сфера над заснеженной равниной',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" className={mono.variable}>
      <body className="bg-surface font-[family-name:var(--font-mono)] text-body antialiased">
        {children}
      </body>
    </html>
  )
}
