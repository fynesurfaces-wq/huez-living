import type { Metadata, Viewport } from 'next';
import './globals.css';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Huez Living — Curated Home Decor, Plants & Cushions', template: '%s | Huez Living' },
  description: 'Huez Living curates premium home decor, artificial plants, hanging grasses, cushions and accents for homes across India.',
  applicationName: 'Huez Living',
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: '#F7F2EA', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
