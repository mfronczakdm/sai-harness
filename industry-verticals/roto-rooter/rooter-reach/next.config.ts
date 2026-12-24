import type { NextConfig } from 'next';
import path from 'node:path';

// Rooter Reach Marketing Hub: a SitecoreAI Marketplace app (standalone extension point). Cloud Portal loads it in an iframe and the
// Marketplace SDK carries every Sitecore call (Authoring GraphQL) through the host, with the signed-in user's token.
//
// The app sits inside the Roto-Rooter website's folder: pin the workspace root to THIS folder, or Next.js picks a
// parent lockfile and compiles the website's src/proxy.ts as if it were ours.
const root = path.resolve(__dirname);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: { root },
  outputFileTracingRoot: root,
  async headers() {
    // Only Sitecore's own hosts (and localhost while developing) may frame the app.
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self' https://*.sitecorecloud.io https://*.sitecore.cloud http://localhost:*",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
