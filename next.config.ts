import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  images: { formats: ['image/webp'], minimumCacheTTL: 86400 },
  experimental: {
    optimizePackageImports: ['lucide-react'],
    cpus: 2,
    outputFileTracingIncludes: {
      '/*': ['./db/migrations/**/*'],
    },
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ] }];
  },
};
export default config;

