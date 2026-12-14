import type { Metadata, Viewport } from 'next'
import { Archivo, Barlow_Condensed, Inter, Space_Grotesk } from 'next/font/google'
import './design-lab/lab.css'

// Preview-only route group for design options. It has its own root layout so the
// live site layout, header, footer and stylesheets are completely untouched.

const bodyFont = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' })
const condensedFont = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700', '800', '900'],
  variable: '--lab-condensed',
  display: 'swap',
})
const archivoFont = Archivo({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--lab-archivo',
  display: 'swap',
})
const groteskFont = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--lab-grotesk',
  display: 'swap',
})

export const metadata: Metadata = {
  title: { default: 'NGMS Design Lab', template: '%s | NGMS Design Lab' },
  description: 'Internal design previews for NextGen Solar. Not part of the public site.',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0a0b0d',
}

export default function LabRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-ZA"
      className={`${bodyFont.variable} ${condensedFont.variable} ${archivoFont.variable} ${groteskFont.variable}`}
    >
      <body>{children}</body>
    </html>
  )
}
