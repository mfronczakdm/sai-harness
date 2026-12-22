import type { NextConfig } from 'next';
import path from 'node:path';

// A stand-alone app: no Sitecore SDK. Content comes from Experience Edge (GraphQL), media from Content Hub public links,
// field data from JD Edwards (src/lib/jde.ts). Images are plain <img> tags pointing at the Content Hub public links.
//
// The app sits inside the Roto-Rooter website's folder: pin the workspace root to THIS folder, or Next.js picks a
// parent lockfile and compiles the website's src/proxy.ts as if it were ours.
const root = path.resolve(__dirname);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: { root },
  outputFileTracingRoot: root,
};

export default nextConfig;
