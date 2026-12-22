'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  fbq?: ((...args: unknown[]) => void) & { queue?: unknown[][]; loaded?: boolean; version?: string; callMethod?: (...args: unknown[]) => void };
  _fbq?: AnalyticsWindow['fbq'];
};

const settings = {
  ga: process.env.NEXT_PUBLIC_GA_ID ?? '',
  gtm: process.env.NEXT_PUBLIC_GTM_ID ?? '',
  meta: process.env.NEXT_PUBLIC_META_PIXEL_ID ?? '',
};

function safePage() {
  const path = location.pathname;
  return !['/forgot-password', '/booking-confirmation', '/login', '/admin'].includes(path) &&
    !path.startsWith('/member/') && !new URLSearchParams(location.search).has('reservation');
}

export function track(event: string, data: Record<string, string | number> = {}) {
  try {
    if (!safePage() || localStorage.getItem('corex-analytics') !== 'yes') return;
    const w = window as AnalyticsWindow;
    const parameters = { ...data, source_page: location.pathname, page_location: location.origin + location.pathname };
    if (settings.gtm) w.dataLayer?.push({ event, ...parameters });
    else w.gtag?.('event', event, parameters);
    const { event_id: eventId, ...metaParameters } = parameters as Record<string, string | number>;
    w.fbq?.('trackCustom', event, metaParameters, eventId ? { eventID: String(eventId) } : undefined);
  } catch { /* Analytics never blocks an interaction. */ }
}

function loadScript(src: string) {
  const script = document.createElement('script');
  script.src = src;
  script.async = true;
  document.head.append(script);
}

export function Analytics() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    if (!safePage() || localStorage.getItem('corex-analytics') !== 'yes') return;
    const w = window as AnalyticsWindow;
    if (w.dataLayer) return;
    w.dataLayer = [];
    if (/^GTM-[A-Z0-9]+$/.test(settings.gtm)) {
      w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      loadScript('https://www.googletagmanager.com/gtm.js?id=' + settings.gtm);
    } else if (/^G-[A-Z0-9]+$/.test(settings.ga)) {
      w.gtag = function () {
        // gtag's command queue uses an Arguments object.
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer?.push(arguments);
      };
      w.gtag('js', new Date());
      w.gtag('config', settings.ga, { send_page_view: false, allow_google_signals: false });
      loadScript('https://www.googletagmanager.com/gtag/js?id=' + settings.ga);
    }
    if (/^\d+$/.test(settings.meta)) {
      const pixel: NonNullable<AnalyticsWindow['fbq']> = (...args) => {
        if (pixel.callMethod) pixel.callMethod(...args);
        else pixel.queue?.push(args);
      };
      pixel.queue = [];
      pixel.loaded = true;
      pixel.version = '2.0';
      w.fbq = w._fbq = pixel;
      pixel('set', 'autoConfig', false, settings.meta);
      pixel('init', settings.meta);
      loadScript('https://connect.facebook.net/en_US/fbevents.js');
    }
  }, [pathname]);

  useEffect(() => {
    if (pathname.startsWith('/programs/')) track('program_view');
    if (pathname === '/checkout') track('begin_checkout');
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a');
      if (!link) return;
      const placement = link.dataset.cta;
      if (placement) track('cta_click', { placement });
      if (link.pathname === '/free-trial') track('free_trial_click', { placement: placement ?? 'navigation' });
      if (link.protocol === 'tel:') track('phone_click');
      if (link.hostname === 'wa.me') track('whatsapp_click');
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  if (!Object.values(settings).some(Boolean)) return null;
  return <div className="analytics-controls">
    <button type="button" className="inline-button" onClick={() => setOpen(!open)} aria-expanded={open}>Analytics preferences</button>
    {open && <div className="panel">
      <p>Allow optional analytics to help improve the site?</p>
      <div className="actions">{(['yes', 'no'] as const).map(choice =>
        <button type="button" className="button secondary" key={choice} onClick={() => {
          localStorage.setItem('corex-analytics', choice);
          location.reload();
        }}>{choice === 'yes' ? 'Allow analytics' : 'Decline analytics'}</button>)}</div>
    </div>}
  </div>;
}


