# COREXGYM

A Next.js App Router implementation of the COREXGYM Athletic Editorial Stitch export. The site includes the 15 reference pages, training and trainer details, editorial articles, protected member access and an administration module.

## Local preview

Install Node.js 24 LTS, then start the preview.

~~~sh
npm ci
npm run dev
~~~

Open [localhost:3000](http://localhost:3000). Demo mode works without a .env file. The first server request creates a SQLite database and applies the migrations in db/migrations. Demo trial and class reservations use real persistence. Demo checkout records a test order without granting membership access.

The site uses the original optimized photos in public/images. To rebuild them, extract the original ZIP at the project root and run node scripts/assets.mjs.

## Accounts and administration

Run the following in a terminal, then enter a password at the hidden prompt. Use a different email and password for each account.

~~~sh
npm run member:add -- member@example.com member "Member Name"
npm run member:add -- admin@example.com admin "Admin Name"
~~~

Sign in at /login. Members reach /member/dashboard and can view active membership periods and manage their own upcoming class reservations. Admins reach /admin and can view recent trial requests, contact messages and class reservations, update trial status, edit existing editorial records, publish classes, update plan prices and verified business details, and export leads as a CSV. The admin editor shows the fields for each record. Changing a class's capacity preserves existing reservations.

Class, contact, trial and checkout operations validate on the server. Trial and class confirmation links are private bearer links. The SQLite tables contain personally identifiable information. Restrict file access to the app account, encrypt disk backups and keep credentials out of source control.

## Live deployment

1. Copy .env.example to .env.local for local configuration. In a deployment, set the same keys through your host's environment configuration. Set the public HTTPS SITE_URL before building.
2. Use Node.js 24 LTS on a persistent host with a dedicated SQLite volume. Set DATABASE_PATH to that volume. Run a single application deployment against the SQLite file. Migrations run automatically. Back up with SQLite's backup tools so WAL state is included.
3. Publish verified hours, phone, address, map and approved social profile URLs. Set BUSINESS_TIMEZONE to the gym's IANA zone. Review the available trial time options, the USD plan prices, and starter Privacy Policy and Terms pages for your actual operating terms. The live mode expects these facts to be maintained by COREXGYM staff.
4. Create a live admin account, publish the real class schedule and review demo photography, trainer profiles and any approved member quote. Demo class slots are excluded in live mode. Keep demo and live databases separate.
5. Run npm ci, npm run lint, npm run typecheck, npm test and npm run build. Run npm start behind HTTPS. Configure the proxy to overwrite x-real-ip and reject direct access before enabling TRUST_PROXY. Add host-level request limits, uptime alerts, error logging, periodic expired-token cleanup and a retention process for submitted personal data.
6. Set COREX_MODE=live for a public deployment. If payments are pending configuration, set PAYMENT_MODE=disabled. Preview mode sends noindex metadata and a restrictive robots.txt.

### Hosted payments

Set PAYMENT_MODE=stripe, STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET. Preview mode accepts Stripe test keys and runs a hosted test checkout. Live mode requires a live key. Point Stripe's webhook endpoint at /api/stripe/webhook and subscribe to checkout.session.completed and checkout.session.async_payment_succeeded. Use the signing secret for that endpoint and test the integration in Stripe test mode first.

The app calculates USD totals from stored plan data. For example, the Performance annual pass shows $109 per month equivalent and charges $1,308 for the year. Plans are prepaid passes with one payment per period. A verified live payment records a 30-day or 365-day period, beginning after any already purchased period. The checkout never handles card numbers. Activate production payment only after approving pricing, tax and refund handling and confirming Stripe availability for the business. A completed live purchase can set its member password through the existing reset flow.

See [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment).

### Transactional email

Configure RESEND_API_KEY and MAIL_FROM with a verified sender. Live trial and class bookings send confirmation email when enabled. Password setup and reset require this provider. Without it, use the account provisioning command and contact the gym for account help. Verified WhatsApp numbers enable click-to-chat. Automated WhatsApp messaging requires a separate provider integration.

### Optional analytics

Set NEXT_PUBLIC_GA_ID or NEXT_PUBLIC_GTM_ID, and optionally NEXT_PUBLIC_META_PIXEL_ID at build time. The footer exposes analytics preferences when at least one provider is configured. Script initialization follows opt-in. Website events use the path without query strings, CTA placement and plan or order metadata where applicable. Inputs to the fitness calculator and form contact fields stay out of the event payload. In GTM, configure tags to avoid collecting query strings or adding automatic duplicate page purchase events.

## Verification

~~~sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:webhook
npm run test:browser
~~~

The browser test starts the production build on a separate port, seeds an isolated database and uses local Chromium. If Chrome or Edge is unavailable, use npx playwright install chromium or specify CHROME_PATH. Browser captures and results are saved under [docs/qa](docs/qa). See the [implementation report](docs/implementation-report.md) for the visual audit, test results and launch dependencies.

