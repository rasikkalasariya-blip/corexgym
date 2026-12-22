import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LoginForm, ResetForm } from '@/components/forms';
import { AdminPage, CheckoutPage, ConfirmationPage, MemberPage, SchedulePage, TrialPage } from '@/components/flows';
import { AboutPage, ArticleDetail, BlogPage, CalculatorPage, CoachesPage, ContactPage, FacilitiesPage,
  LegalPage, MembershipPage, ProgramDetail, ProgramsPage, TrainerDetail, TransformationsPage } from '@/components/pages';
import { privateRoutes, routes } from '@/lib/content';
import { catalog, coaches, demo, posts } from '@/lib/server';

export const dynamic = 'force-dynamic';
type RouteProps = {
  params: Promise<{ route: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function pathOf(route: string[]) { return '/' + route.join('/'); }

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const segments = (await params).route;
  const path = pathOf(segments);
  const base = routes[path as keyof typeof routes];
  const [section, slug] = segments;
  const item = section === 'programs' ? catalog().find(entry => entry.slug === slug) :
    section === 'trainers' ? coaches().find(entry => entry.slug === slug) :
    section === 'blog' ? posts().find(entry => entry.slug === slug) : undefined;
  const title = base?.[0] ?? (item && ('title' in item ? item.title : item.name));
  const description = base?.[1] ?? item?.description;
  if (!title) return { title: 'Page Not Found', robots: { index: false, follow: false } };
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: demo || privateRoutes.includes(path) ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { title, description, url: path, type: section === 'blog' && slug ? 'article' : 'website',
      images: [item ? '/images/' + item.image + '.webp' : '/images/social.jpg'], siteName: 'COREXGYM' },
    twitter: { card: 'summary_large_image', title, description, images: [item ? '/images/' + item.image + '.webp' : '/images/social.jpg'] },
    referrer: privateRoutes.includes(path) || path === '/schedule' ? 'no-referrer' : undefined,
  };
}

export default async function Page({ params, searchParams }: RouteProps) {
  const segments = (await params).route;
  const query = await searchParams;
  const get = (key: string) => typeof query[key] === 'string' ? query[key] : undefined;
  switch (pathOf(segments)) {
    case '/programs': return <ProgramsPage />;
    case '/free-trial': return <TrialPage goal={get('goal')} />;
    case '/membership': return <MembershipPage />;
    case '/checkout': return <CheckoutPage plan={get('plan')} billing={get('billing')} order={get('order')} />;
    case '/booking-confirmation': return <ConfirmationPage pass={get('pass')} />;
    case '/about': return <AboutPage />;
    case '/trainers': return <CoachesPage />;
    case '/schedule': return <SchedulePage classId={get('class')} reservation={get('reservation')} />;
    case '/calculators': return <CalculatorPage />;
    case '/facilities': return <FacilitiesPage />;
    case '/transformations': return <TransformationsPage />;
    case '/blog': return <BlogPage />;
    case '/contact': return <ContactPage />;
    case '/login': return <section className="section centered-shell"><LoginForm reset={get('reset') === '1'} /></section>;
    case '/forgot-password': return <section className="section centered-shell"><ResetForm token={get('token')} /></section>;
    case '/privacy-policy': return <LegalPage privacy />;
    case '/terms': return <LegalPage privacy={false} />;
    case '/member/dashboard': return <MemberPage />;
    case '/admin': return <AdminPage />;
  }
  if (segments.length === 2) {
    const [section, slug] = segments;
    if (section === 'programs') {
      const item = catalog().find(entry => entry.slug === slug);
      if (item) return <ProgramDetail item={item} />;
    }
    if (section === 'trainers') {
      const item = coaches().find(entry => entry.slug === slug);
      if (item) return <TrainerDetail item={item} />;
    }
    if (section === 'blog') {
      const item = posts().find(entry => entry.slug === slug);
      if (item) return <ArticleDetail item={item} />;
    }
  }
  notFound();
}

