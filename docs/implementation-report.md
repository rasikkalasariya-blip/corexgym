# COREXGYM implementation report

## Reference audit

The Stitch archive includes 30 HTML files spanning desktop and mobile versions of 15 routes, a design-system document, 58 source PNGs and a standalone 1600 × 1200 WebP. The HTML and design system are the visual baseline. The WebP depicts a separate layout, set of assets and pricing structure. It was reviewed alongside the exports and was not used as website imagery. The referenced component sticker sheets were absent, so the repeated button, card, tabs, field and accordion variants were read from the page exports.

Asset inspection found 18 unique source photos. The homepage set contains all of them. The original PNG copies total 87.7 MB. The 18 shared WebPs total 1.8 MB before responsive resizing. Responsive image sizing, eager hero loading and local Barlow Condensed and Manrope fonts eliminate runtime dependencies on the Stitch CDN.

The route map covers home, programs, free trial, membership, checkout, booking confirmation, about, trainers, schedule, calculators, facilities, transformations, blog, contact and member login. Supporting routes cover program details, coach profiles, articles, legal information, password reset, a member dashboard and role-protected administration. Shared modules provide navigation, calls to action, card and grid layouts, form states, filtering, the calculator, pricing, the facility viewer, FAQ, class booking and image comparisons.

## Design decisions

- Reference hierarchy, fonts and surface colors carry through the public pages. The homepage uses the desktop asymmetric program grid and the separate stacked mobile hero layout. All six program cards remain available on mobile.
- The demo rating and unverified numerical outcomes were removed. The reference comparison images and story text are labeled illustrative. An approved testimonial can be published from admin.
- Test plans preserve the reference pricing and show the actual annual amount. The reference card fields become hosted Stripe checkout when configured. Billing is prepaid and does not automatically renew.
- The full site shares one navigation and footer with real page links. Contact and social shortcuts appear when the associated verified business settings are supplied. Demo date navigation is generated from the current week.
- The mobile trial layout puts the reservation form immediately after the introduction. The image comparison uses a crop that keeps the subjects’ faces visible and excludes the reference image’s embedded outcome labels.
- The first-visit trial is recorded only after SQLite persistence. The calendar asset is generated from the stored date and time. Any confirmation email depends on the configured provider.
- The fitness calculator uses the published Mifflin–St Jeor resting-energy formula, a selectable activity estimate and a consistent integer-calorie macro split. The displayed gram values are rounded for readability. [Original research](https://pubmed.ncbi.nlm.nih.gov/2305711/)

## Verification

- Production build, ESLint and TypeScript passed. All three calculator tests passed, including unit equivalence, macro calorie totals and out-of-range inputs.
- Playwright verified the 15 public routes, legal and reset pages, and representative program, trainer and article details. The 15 primary pages were also checked at 320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440 and 1920 pixels with no page overflow. The run reported no missing assets or browser console errors. [Browser results](qa/browser-results.json)
- Persisted trial reservations, add-to-calendar, contact submission, class filters, class booking and cancellation, capacity checks, annual checkout totals, duplicate submissions, role restrictions, admin CSV export and one-use password reset all passed. The reset used a fixture token because no delivery provider is configured.
- Stripe SDK test fixtures verified signed webhook acceptance, rejection of an invalid signature, total reconciliation, duplicate event handling and test-mode isolation. The simulated annual Performance checkout recorded a $1,308 order total. Live entitlement creation and hosted payment collection require real Stripe credentials.
- Axe reported no automated WCAG violations on 10 pages. Keyboard checks included mobile navigation dismissal, FAQ expansion, the comparison slider and the gallery dialog. [Axe results](qa/accessibility-axe.json)
- A throttled 390 px browser trace isolated a font swap that changed the homepage headline’s line count during loading. Preloading the local fonts and sizing the display fallback to match reduced the measured layout shift from 0.171 to 0.002 in the repeat trace. [Cold Lighthouse run before the font change](qa/lighthouse-before-font-preload.json)
- Browser screenshots were captured against the desktop and mobile Stitch references. The review refined the headline wrap and athlete crop, restored the interior pages’ light content bands and corrected tablet image overflow. [Desktop](qa/home-1440.jpg), [Laptop](qa/home-1280.jpg), [Tablet](qa/home-768.jpg), [Mobile](qa/home-390.jpg)
- The two page indexes show all 30 desktop and mobile reference and implementation views in the same order. [Stitch reference index](qa/stitch-reference-index.jpg), [Implementation page index](qa/implementation-page-index.jpg)

### Lighthouse

The initial delivery recorded 74 performance, 100 accessibility and 100 SEO. Style, layout and script evaluation dominated the trace. An earlier isolated run scored 88 performance, with 454 ms of Total Blocking Time. [Earlier isolated run](qa/lighthouse-live-mobile-initial.json)

The earlier demo run ran alongside browser tests and used the preview crawler restrictions. It scored 69 performance, 100 accessibility and 69 SEO. The preview intentionally sends noindex directives. INP and field Core Web Vitals require real-user traffic. [Demo Lighthouse audit](qa/lighthouse-mobile.json)

### Mobile performance follow-up

- Deferred browser layout and painting for below-the-fold homepage sections and program cards on mobile. The sections reserve space and remain available to assistive technology and in-page navigation. [MDN content visibility reference](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/content-visibility)
- Kept the calculator, transformation carousel, schedule, pricing and facility gallery in the server-rendered homepage. On a cold load, React hydrates those controls near the viewport or on interaction. Returning through the site navigation renders them normally. Static program cards and FAQ markup render on the server.
- Removed the document-wide JavaScript mutation and reveal observers, stopped automatic prefetching on primary navigation and calls to action, and use native responsive image markup with the existing Next.js image loader. The hero uses pre-sized WebPs from the original Stitch photo and high fetch priority.
- Mobile hero copy and imagery paint at full opacity on entry. Scroll reveals and content changes use movement without lowering text contrast. Page hierarchy, copy, colors, fonts and the original assets remain in place.
- The production build, lint, calculator unit tests and Playwright suite passed. The mobile suite exercised below-the-fold controls after a cold load and after navigating away and back, and rechecked all 15 primary pages at 11 viewport widths. Screenshots were refreshed at 390, 768, 1280 and 1440 px. [Browser results](qa/browser-results.json)

### Final mobile Lighthouse verification

The optimized production build was audited five times with Lighthouse 13.9.1's simulated-mobile profile, fresh Chrome profiles, `COREX_MODE=live`, and the same localhost route. The implementation reduced the homepage transfer from 596,910 bytes in the comparable baseline to 428,673 bytes (28%); image transfer fell from 324,754 to 170,801 bytes. The latest runs all retained accessibility and SEO scores of 100 and CLS of 0. Lighthouse remains sensitive to shared CPU scheduling: the five performance scores were 79, 84, 92, 80 and 81 (median 81; best 92). The best run had LCP 1.49 s, FCP 1.04 s and TBT 343 ms. The optimization is therefore verified as a substantial main-thread and payload improvement, but a consistent 90+ score cannot be claimed from this local simulated environment; the remaining variance is dominated by browser style/layout and script scheduling rather than a visual or functional regression.

Raw audits: [run 1](qa/lighthouse-mobile-final-1.json), [run 2](qa/lighthouse-mobile-final-2.json), [run 3](qa/lighthouse-mobile-final-3.json), [run 4](qa/lighthouse-mobile-final-4.json), [run 5](qa/lighthouse-mobile-final-5.json). The earlier 74-point baseline remains available at [baseline](qa/lighthouse-mobile-baseline.json).

## Production dependencies

- Business address, hours, phone, location URLs, timezone, training qualifications, approved story assets, and approved membership pricing and terms need confirmation.
- Live payment processing depends on approved credentials, a reachable Stripe webhook, verified tax and refund handling and a supported account. Demo completion cannot activate a membership.
- Resend configuration is required for live booking messages and remote password reset delivery. Optional GA4, GTM and Meta IDs should be configured and checked under the business’s consent requirements.
- A persistent Node server and private SQLite volume are required. Admin content editing covers the existing programs, trainers and articles, class publishing, trial status, membership prices, business settings and one approved testimonial. Deployments requiring multiple independently scaled application nodes need a shared database.
- Core Web Vitals field targets need measurement from actual visitors after deployment.

