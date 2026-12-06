import type { Metadata, Viewport } from 'next'
import { Playfair_Display, Prompt } from 'next/font/google'
import './globals.css'

const prompt = Prompt({
  subsets: ['thai', 'latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-prompt',
  display: 'swap',
})

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'จองคิว | The Queen Salon and Spa',
  description: 'จองบริการทำผม เฮดสปา และทรีทเมนต์ที่ The Queen Salon and Spa ออนไลน์ ชำระเงินที่หน้าร้าน',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FBF8F3',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${prompt.variable} ${playfair.variable} overflow-x-hidden`}>
      <body className="min-h-[100dvh] overflow-x-hidden bg-ivory font-sans text-ink antialiased">{children}</body>
    </html>
  )
}
