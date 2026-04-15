import type { Metadata } from 'next';
import { Inter, Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import Script from 'next/script';
import { Providers } from './providers';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'HackersHeaven — Real-time Hackathon Collaboration',
  description:
    'The ultimate hackathon workspace. Chat, kanban, docs, AI mentor, and submission — all in one place.',
  keywords: ['hackathon', 'collaboration', 'real-time', 'team', 'workspace'],
  openGraph: {
    title: 'HackersHeaven',
    description:
      'Real-time hackathon collaboration platform with AI mentor, kanban boards, and team workspace.',
    type: 'website',
    locale: 'en_US',
    siteName: 'HackersHeaven',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HackersHeaven',
    description:
      'Real-time hackathon collaboration platform with AI mentor, kanban boards, and team workspace.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-background text-on-background font-body antialiased">
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
