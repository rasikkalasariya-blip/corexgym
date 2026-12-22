'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, LockKeyhole, Menu, X } from 'lucide-react';
import { Brand, Cta } from './ui';
import { navigation } from '@/lib/content';

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const active = (href: string) => href === '/' ? pathname === '/' : pathname.startsWith(href);
  const minimal = ['/checkout', '/booking-confirmation', '/login', '/forgot-password'].includes(pathname);
  if (minimal) return <>
    <Link href="#main" className="skip-link">Skip to content</Link>
    <header className="site-header"><div className="wrap nav-inner minimal-nav">
      <Link href={pathname === '/checkout' ? '/membership' : '/'} className="nav-back"><ArrowLeft size={16} /><span>{pathname === '/checkout' ? 'Memberships' : 'Home'}</span></Link>
      <Brand /><span className="nav-secure"><LockKeyhole size={15} />{pathname === '/checkout' ? 'Secure Checkout' : 'COREXGYM'}</span>
    </div></header>
  </>;
  const announcement = !pathname.startsWith('/member/') && pathname !== '/admin';
  return <>
    <Link href="#main" className="skip-link">Skip to content</Link>
    {announcement && <Link href="/free-trial" prefetch={false} className="announcement" data-desktop-only={['/membership', '/free-trial'].includes(pathname) || undefined} data-cta="announcement">
      <span className="desktop-copy">Your fitness journey starts here — Claim your free trial</span>
      <span className="mobile-copy">Claim your free gym trial</span><ArrowRight size={15} aria-hidden />
    </Link>}
    <header className="site-header" onKeyDown={event => {
      if (event.key === 'Escape' && open) { setOpen(false); menuButton.current?.focus(); }
    }}>
      <div className="wrap nav-inner">
        <Brand />
        <nav className="desktop-nav" aria-label="Primary navigation">
          {navigation.map(([label, href]) => <Link key={href} href={href} prefetch={false} aria-current={active(href) ? 'page' : undefined}>{label}</Link>)}
        </nav>
        <div className="nav-actions">
          <Link className="nav-login" href="/login" prefetch={false}>Member Login</Link>
          <Cta href="/free-trial" arrow={false} placement="header"><span className="desktop-copy">Book Free Trial</span><span className="mobile-copy">Free Trial</span></Cta>
          <button type="button" ref={menuButton} className="icon-button menu-button" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-controls="mobile-nav" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
      </div>
      <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile navigation" hidden={!open}>
        {[...navigation, ['Class Schedule', '/schedule'], ['Facilities', '/facilities'], ['Transformations', '/transformations'], ['Training Blog', '/blog'], ['Member Login', '/login']].map(([label, href]) =>
          <Link key={href} href={href} prefetch={false} aria-current={active(href) ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</Link>)}
      </nav>
    </header>
  </>;
}

export function StickyCTA() {
  const pathname = usePathname();
  if (!['/', '/about', '/programs', '/facilities', '/trainers', '/transformations', '/blog'].some(path => pathname === path)) return null;
  return <div className="sticky-trial"><Cta href="/free-trial" placement="mobile_sticky">Claim Your Free Trial</Cta></div>;
}


