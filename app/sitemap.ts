import type { MetadataRoute } from 'next';
import { privateRoutes, routes } from '@/lib/content';
import { catalog, coaches, posts, siteUrl } from '@/lib/server';
export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const details = [
    ...catalog().map(item => '/programs/' + item.slug), ...coaches().map(item => '/trainers/' + item.slug),
    ...posts().map(item => '/blog/' + item.slug),
  ];
  return [...Object.keys(routes).filter(path => !privateRoutes.includes(path)), ...details].map(path => ({ url: siteUrl + path }));
}

