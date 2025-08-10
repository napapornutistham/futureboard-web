import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Toaster } from 'react-hot-toast';
import { LanguageProvider } from '@/lib/LanguageContext';
import Script from 'next/script';
import '@/app/interceptors';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
title: "Futureboard - Building Tomorrow's Solutions Today",
description: "Futureboard is a forward-thinking technology company specializing in innovative web applications, mobile solutions, and digital experiences that shape the future of how we interact with technology.",
keywords: "technology, web development, mobile apps, digital solutions, innovation, Futureboard",
  authors: [{ name: 'FutureBoard Team' }],
  creator: 'FutureBoard',
  publisher: 'FutureBoard',
  robots: 'index, follow',
  openGraph: {
    title: "Futureboard - Building Tomorrow's Solutions Today",
    description: 'Creating simple, smart digital tools that improve everyday life. From bill-splitting apps to career acceleration platforms - technology that empowers success.',
    url: 'https://futureboard.xyz',
    siteName: 'FutureBoard',
    images: [
      {
        url: 'https://futureboard.xyz/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Futureboard - Building Tomorrow\'s Solutions Today',
        type: 'image/png',
      },
      {
        url: '/images/Futureboard_bw.svg',
        width: 1200,
        height: 630,
        alt: 'Futureboard - Building Tomorrow\'s Solutions Today',
        type: 'image/svg+xml',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "Futureboard - Building Tomorrow's Solutions Today",
    description: 'Creating simple, smart digital tools that improve everyday life. From bill-splitting apps to career acceleration platforms - technology that empowers success.',
    images: ['/opengraph-image'],
    creator: '@futureboard',
  },
  alternates: {
    canonical: 'https://futureboard.xyz',
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta property="og:image" content="https://www.futureboard.xyz/opengraph-image" />
        <Script
          src={`https://www.google.com/recaptcha/api.js?render=${process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY}`}
          strategy="afterInteractive"
        />
      </head>
      <body
        className={`${spaceGrotesk.variable} ${geistSans.variable} ${geistMono.variable} antialiased min-h-screen flex`}
      >
        <LanguageProvider>
          <main className="flex-1">
            {children}
          </main>
          <Toaster position="bottom-center" />
        </LanguageProvider>
      </body>
    </html>
  );
}
