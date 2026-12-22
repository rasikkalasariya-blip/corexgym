import type { Metadata } from 'next';
import Home from '@/components/home';
import { routes } from '@/lib/content';
import { demo } from '@/lib/server';

export const dynamic = 'force-dynamic';

const [title, description] = routes['/'];
const images = ['/images/social.jpg'];

export const metadata: Metadata = {
  title: { absolute: 'COREXGYM — Build Your Strongest Self' },
  description,
  alternates: { canonical: '/' },
  robots: { index: !demo, follow: !demo },
  openGraph: { title, description, url: '/', type: 'website', images, siteName: 'COREXGYM' },
  twitter: { card: 'summary_large_image', title, description, images },
};

export default function HomePage() {
  return <Home />;
}
