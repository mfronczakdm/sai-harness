import type { Metadata, Viewport } from 'next';
import './globals.css';
import './hub.css';

export const metadata: Metadata = {
  title: 'Rooter Reach Marketing Hub',
  description: 'Manage offers and other marketing content across the Roto-Rooter location network.',
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
