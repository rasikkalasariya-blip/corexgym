import { getImageProps } from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, Dumbbell, PlayCircle } from 'lucide-react';

export function Brand() {
  return <Link href="/" className="brand" aria-label="COREXGYM home">
    <span className="brand-icon"><Dumbbell size={21} /></span>
    <span>COREX<span className="accent">GYM</span></span>
  </Link>;
}

export function Cta({ href, children, kind = 'primary', arrow = true, placement, play = false }: {
  href: string; children: ReactNode; kind?: 'primary' | 'secondary' | 'text'; arrow?: boolean; placement?: string; play?: boolean;
}) {
  return <Link href={href} prefetch={false} className={'button ' + kind} data-cta={placement ?? 'content'}>
    {play && <PlayCircle size={19} className="accent" />}{children}
    {arrow && <ArrowRight size={17} className="cta-arrow" aria-hidden />}
  </Link>;
}

export function Photo({ name, alt, sizes = '(max-width: 700px) 100vw, 50vw', eager = false, className = '' }: {
  name: string; alt: string; sizes?: string; eager?: boolean; className?: string;
}) {
  const { props } = getImageProps({
    className: 'photo ' + className, src: '/images/' + name + '.webp', alt, fill: true, sizes,
    loading: eager ? 'eager' : 'lazy', fetchPriority: eager ? 'high' : 'low',
  });
  // The loader supplies responsive URLs and the alt text above. The browser owns loading.
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img {...props} />;
}

export function HeroPhoto({ alt }: { alt: string }) {
  // This above-the-fold image uses pre-sized copies of the Stitch original.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="photo hero-photo" src="/images/hero.webp" alt={alt}
    srcSet="/images/hero-480.webp 480w, /images/hero-768.webp 768w, /images/hero-1024.webp 1024w, /images/hero.webp 1376w"
    sizes="100vw" fetchPriority="high" loading="eager" decoding="async" />;
}

export function Heading({ tag, title, children, center = false }: {
  tag?: string; title: ReactNode; children?: ReactNode; center?: boolean;
}) {
  return <div className={'section-heading' + (center ? ' centered' : '')}>
    {tag && <p className="eyebrow">{tag}</p>}
    <h2>{title}</h2>{children && <p className="intro">{children}</p>}
  </div>;
}

export function PageHeading({ tag, title, children }: { tag?: string; title: ReactNode; children?: ReactNode }) {
  return <div className="page-heading wrap">
    {tag && <p className="eyebrow">{tag}</p>}
    <h1>{title}</h1>{children && <p className="intro">{children}</p>}
  </div>;
}

export function PhotoCard({ name, image, description, href }: { name: string; image: string; description: string; href: string }) {
  return <Link className="photo-card zoom" href={href} prefetch={false}>
    <Photo name={image} alt="" />
    <div className="photo-card-info">
      <div><h3>{name}</h3>{description && <p>{description}</p>}</div>
      <span className="arrow-box"><ArrowRight size={22} aria-hidden /></span>
    </div>
  </Link>;
}

export function Closing({ title = 'Your Future Self Starts Today.' }: { title?: string }) {
  return <section className="closing">
    <Photo name="closing" alt="" sizes="100vw" />
    <div className="wrap closing-inner">
      <p className="eyebrow">Start Here</p><h2>{title}</h2>
      <p className="intro">Step inside COREXGYM and find the right place to start.</p>
      <div className="actions"><Cta href="/free-trial" placement="closing">Claim Your Free Trial</Cta>
        <Cta href="/membership" kind="secondary" placement="closing">Explore Memberships</Cta></div>
    </div>
  </section>;
}

export function JsonLd({ value }: { value: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify(value).replaceAll('<', '\\u003c'),
  }} />;
}

