import type { MetadataRoute } from 'next';
import { demo, siteUrl } from '@/lib/server';
export const dynamic = 'force-dynamic';
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: demo ? undefined : '/', disallow: demo ? '/' : ['/api/', '/admin', '/member/', '/checkout', '/booking-confirmation', '/forgot-password'] },
    sitemap: demo ? undefined : siteUrl + '/sitemap.xml',
  };
}

