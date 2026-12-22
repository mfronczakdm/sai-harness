import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Roto-Rooter Field',
  description: 'Roto-Rooter field service app: jobs, governed alerts, procedures and offers.',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'RR Field', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icon.svg', apple: '/icon.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#2a1768',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="device">{children}</div>
      </body>
    </html>
  );
}
