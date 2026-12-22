import './globals.scss';
import DemoActivityTracker from 'lib/rr-demo-activity';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <DemoActivityTracker />
      </body>
    </html>
  );
}
