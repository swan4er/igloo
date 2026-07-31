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
      <body className="bg-[#0b0e12] font-[family-name:var(--font-mono)] text-slate-200 antialiased">
        {children}
      </body>
    </html>
  )
}
