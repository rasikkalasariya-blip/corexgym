import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { chromium } from 'playwright';
import { hashPassword, token, tokenHash } from '../lib/security.ts';

const port = Number(process.env.COREX_TEST_PORT || 4314);
const url = 'http://localhost:' + port;
const qa = 'docs/qa';
const databasePath = resolve('.data', 'browser-' + randomUUID() + '.sqlite');
const chrome = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
await mkdir(qa, { recursive: true });

const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', 'localhost', '--port', String(port)], {
  env: { ...process.env, COREX_MODE: 'demo', PAYMENT_MODE: 'demo', SITE_URL: url, DATABASE_PATH: databasePath,
    RESEND_API_KEY: '', MAIL_FROM: '', NEXT_TELEMETRY_DISABLED: '1' },
  stdio: 'inherit', windowsHide: true,
});
const logs = [];
let browser;
let database;

async function step(name, operation) {
  await operation();
  logs.push(name);
  console.log('PASS', name);
}

try {
  for (let attempt = 0; attempt < 80; attempt++) {
    const healthy = await fetch(url).then(response => response.ok).catch(() => false);
    if (healthy) break;
    if (attempt === 79 || server.exitCode !== null) throw new Error('The production server did not become ready.');
    await new Promise(done => setTimeout(done, 250));
  }

  database = new DatabaseSync(databasePath, { timeout: 5000 });
  const adminEmail = 'admin@example.test';
  const memberEmail = 'member@example.test';
  const adminId = randomUUID();
  const memberId = randomUUID();
  const password = 'Browser check passphrase 27';
  const passwordHash = await hashPassword(password);
  const userInsert = database.prepare('INSERT INTO users (id,email,name,password,role) VALUES (?,?,?,?,?)');
  userInsert.run(adminId, adminEmail, 'QA Admin', passwordHash, 'admin');
  userInsert.run(memberId, memberEmail, 'QA Member', passwordHash, 'member');

  browser = await chromium.launch({ executablePath: chrome, headless: true, args: ['--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const badResponses = [];
  page.on('response', response => {
    if (response.status() >= 400 && ['document','image','stylesheet','script'].includes(response.request().resourceType())) {
      badResponses.push(response.status() + ' ' + response.url());
    }
  });
  const go = path => page.goto(url + path, { waitUntil: 'networkidle' });
  const expectText = value => page.getByText(value, { exact: false }).first().waitFor();
  const api = (action, payload) => fetch(url + '/api/action/' + action, {
    method: 'POST', headers: { Origin: url, 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  });
  const formsByName = name => page.locator('[name="' + name + '"]');
  const date = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().slice(0,10);
  const publicRoutes = [
    '/', '/programs', '/free-trial', '/membership', '/checkout', '/booking-confirmation', '/about',
    '/trainers', '/schedule', '/calculators', '/facilities', '/transformations', '/blog', '/contact', '/login',
    '/privacy-policy', '/terms', '/forgot-password', '/programs/strength-training', '/trainers/marcus-vance',
    '/blog/strength-training-for-beginners',
  ];

  await step('All requested pages and representative details render and expose one h1', async () => {
    for (const path of publicRoutes) {
      assert.equal((await go(path)).status(), 200, path);
      assert.equal(await page.locator('h1').count(), 1, path);
      assert.ok(await page.locator('link[rel="canonical"]').count(), path);
    }
    for (const path of ['/robots.txt','/sitemap.xml','/icon.svg']) assert.equal((await fetch(url + path)).status, 200);
  });

  await step('Homepage CTA saves a valid trial and offers a calendar event', async () => {
    await go('/');
    await page.locator('#hero').getByRole('link', { name: 'Claim Your Free Trial' }).click();
    await page.waitForURL('**/free-trial');
    await page.getByRole('button', { name: 'Confirm Free Trial Pass' }).click();
    assert.match(page.url(), /free-trial$/);
    await formsByName('name').fill('QA Trial');
    await formsByName('email').fill('trial@example.test');
    await formsByName('phone').fill('+1 555 000 0000');
    await formsByName('goal').selectOption('Strength');
    await formsByName('date').fill(date);
    await formsByName('time').selectOption('17:00');
    await formsByName('consent').check();
    await page.getByRole('button', { name: 'Confirm Free Trial Pass' }).click();
    await page.waitForURL('**/booking-confirmation?pass=*');
    await expectText('You Are Booked In.');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Add to Calendar' }).click()]);
    assert.equal(download.suggestedFilename(), 'corexgym-trial.ics');
    assert.match(readFileSync(await download.path(), 'utf8'), /BEGIN:VEVENT/);
  });

  await step('Trial requests are idempotent and invalid dates fail without persistence', async () => {
    const payload = { name: 'QA Retry', email: 'retry@example.test', phone: '+1 555 000 0000', goal: 'Strength',
      experience: 'Some experience', date, time: '09:00', consent: 'on', request_id: randomUUID() };
    const responses = await Promise.all([api('trial', payload), api('trial', payload)]);
    assert.ok(responses.every(response => response.ok));
    const [original, retry] = await Promise.all(responses.map(response => response.json()));
    assert.equal(original.redirect, retry.redirect);
    assert.equal(Boolean(original.conversion) || Boolean(retry.conversion), false);
    assert.equal(database.prepare('SELECT count(*) AS amount FROM trials WHERE email=?').get(payload.email).amount, 1);
    const invalid = await api('trial', { ...payload, email: 'invalid@example.test', date: '2026-02-31', request_id: randomUUID() });
    assert.equal(invalid.status, 400);
    assert.equal(database.prepare('SELECT count(*) AS amount FROM trials WHERE email=?').get('invalid@example.test').amount, 0);
  });

  await step('Program and article filters, trainer profiles and FAQ links work', async () => {
    await go('/programs');
    await page.getByRole('button', { name: 'Strength', exact: true }).click();
    assert.equal(await page.locator('.filtered-grid article').count(), 1);
    await page.getByRole('link', { name: 'View Program' }).click();
    await page.waitForURL('**/programs/strength-training');
    await expectText('Who It Is For');
    await go('/trainers');
    await page.getByRole('link', { name: 'View Profile' }).first().click();
    await page.waitForURL('**/trainers/marcus-vance');
    await expectText('Request a Consultation');
    await go('/blog');
    await page.getByRole('button', { name: 'Nutrition', exact: true }).click();
    assert.equal(await page.locator('.filtered-grid article').count(), 3);
    await page.getByRole('link', { name: 'Read Article' }).first().click();
    await page.waitForURL(/\/blog\/[^/]+$/);
    await go('/');
    const faq = page.locator('details').filter({ hasText: 'Can beginners join the gym?' });
    await faq.locator('summary').press('Enter');
    assert.equal(await faq.getAttribute('open'), '');
  });

  await step('Calculator matches expected output and preserves values across unit conversions', async () => {
    await go('/calculators');
    await formsByName('age').fill('30');
    await formsByName('height').fill('175');
    await formsByName('weight').fill('75');
    await formsByName('sex').selectOption('male');
    await page.getByRole('button', { name: 'Calculate My Fitness Plan' }).click();
    await expectText('2,633');
    await page.getByRole('button', { name: 'Imperial', exact: true }).click();
    await page.getByRole('button', { name: 'Calculate My Fitness Plan' }).click();
    await expectText('2,633');
    assert.equal(await formsByName('weight').inputValue(), '165.35');
  });

  await step('Annual checkout reconciles price and retries without activation or duplicate rows', async () => {
    await go('/membership');
    await page.getByRole('button', { name: 'Annual', exact: true }).click();
    await page.getByRole('link', { name: 'Choose Performance' }).click();
    await page.waitForURL('**/checkout?plan=performance&billing=annual');
    await expectText('$1,308');
    await formsByName('name').fill('QA Buyer');
    await formsByName('email').fill('buyer@example.test');
    await formsByName('consent').check();
    await page.getByRole('button', { name: /Complete Test Checkout/ }).click();
    await page.waitForURL('**/checkout?order=*');
    await expectText('Demo checkout complete.');
    const order = database.prepare('SELECT total, status FROM orders WHERE email=?').get('buyer@example.test');
    assert.equal(order.total, 130800);
    assert.equal(order.status, 'test-complete');
    const payload = { name: 'Retry Buyer', email: 'purchase@example.test', plan: 'starter', billing: 'monthly', consent: 'on', request_id: randomUUID(), total: 1 };
    const first = await api('checkout', payload);
    const second = await api('checkout', payload);
    assert.equal(first.status, 200);
    assert.deepEqual(await first.json(), await second.json());
    assert.equal(database.prepare('SELECT total FROM orders WHERE email=?').get(payload.email).total, 7900);
    assert.equal(database.prepare('SELECT count(*) AS amount FROM orders WHERE email=?').get(payload.email).amount, 1);
    assert.equal(database.prepare('SELECT count(*) AS amount FROM memberships').get().amount, 0);
    assert.equal((await fetch(url + '/api/stripe/webhook', { method: 'POST', body: '{}' })).status, 404);
  });

  await step('Class filtering, reservation, cancellation and capacity are backed by storage', async () => {
    await go('/schedule');
    await page.getByLabel('Coach').selectOption('Marcus Vance');
    assert.equal(await page.locator('.class-row').count(), 1);
    await page.getByRole('link', { name: 'Book Class' }).first().click();
    await page.waitForURL(/class=/);
    await formsByName('name').fill('QA Class');
    await formsByName('email').fill('class@example.test');
    await page.getByRole('button', { name: 'Reserve My Spot' }).click();
    await page.waitForURL(/reservation=/);
    await expectText('Reservation Confirmed');
    await page.getByRole('button', { name: 'Cancel Class Reservation' }).click();
    await expectText('Reservation Cancelled');
    const id = 'qa-capacity';
    database.prepare('INSERT INTO classes VALUES (?,?,?,?,?,?,?,?,1)').run(id, 'QA Capacity', 'QA', 'QA Coach', date, '10:00', 45, 1);
    const payload = { name: 'QA Capacity', email: 'capacity@example.test', class_id: id, request_id: randomUUID() };
    const first = await api('class', payload);
    const retry = await api('class', payload);
    const full = await api('class', { ...payload, email: 'capacity2@example.test', request_id: randomUUID() });
    assert.equal(first.status, 200);
    assert.deepEqual(await first.json(), await retry.json());
    assert.equal(full.status, 409);
  });

  await step('Gallery dialog, transformation slider and contact form work', async () => {
    await go('/facilities');
    await page.getByRole('button', { name: /View Strength/ }).click();
    assert.equal(await page.locator('dialog[open]').count(), 1);
    await page.keyboard.press('ArrowRight');
    await expectText('2 / 3');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog[open]').count(), 0);
    await go('/transformations');
    await page.getByRole('slider').press('ArrowRight');
    assert.equal(await page.getByRole('slider').inputValue(), '51');
    await go('/contact');
    await formsByName('name').fill('QA Contact');
    await formsByName('email').fill('contact@example.test');
    await formsByName('subject').fill('Training question');
    await formsByName('message').fill('I would like more information.');
    await page.getByRole('button', { name: 'Send Message' }).click();
    await expectText('Your message has been saved');
    assert.ok(database.prepare('SELECT id FROM contacts WHERE email=?').get('contact@example.test'));
  });

  const logIn = async (email, pass) => {
    await go('/login');
    await formsByName('email').fill(email);
    await formsByName('password').fill(pass);
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  };

  await step('Protected membership, signed-in role checks, one-use reset and admin export', async () => {
    await go('/member/dashboard');
    assert.match(page.url(), /\/login$/);
    assert.equal((await fetch(url + '/api/admin/export')).status, 403);
    await logIn(memberEmail, password);
    await page.waitForURL('**/member/dashboard');
    await go('/admin');
    assert.match(page.url(), /\/member\/dashboard$/);
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await page.waitForURL('**/login');
    const secret = token();
    database.prepare('INSERT INTO password_resets VALUES (?,?,unixepoch()+1800)').run(tokenHash(secret), memberId);
    await go('/forgot-password?token=' + secret);
    const newPassword = 'Updated browser passphrase 93';
    await formsByName('password').fill(newPassword);
    await page.getByRole('button', { name: 'Update Password' }).click();
    await page.waitForURL('**/login?reset=1');
    assert.equal((await api('reset', { token: secret, password: newPassword })).status, 400);
    await logIn(memberEmail, newPassword);
    await page.waitForURL('**/member/dashboard');
    await logIn(adminEmail, password);
    await page.waitForURL('**/admin');
    await expectText('COREXGYM Dashboard');
    const exported = await page.request.get(url + '/api/admin/export');
    assert.equal(exported.status(), 200);
    assert.match(await exported.text(), /QA Contact/);
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await page.waitForURL('**/login');
  });

  await step('Mobile navigation and keyboard dismissal', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await go('/');
    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    const nav = page.getByRole('navigation', { name: 'Mobile navigation' });
    await nav.getByRole('link', { name: 'Class Schedule' }).click();
    await page.waitForURL('**/schedule');
    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    await page.keyboard.press('Escape');
    assert.equal(await nav.count(), 0);
  });

  await step('Offscreen homepage controls work after scrolling on mobile', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await go('/');
    const calculator = page.locator('#calculator');
    await calculator.locator('[name=age]').fill('30');
    await calculator.locator('[name=sex]').selectOption('male');
    await calculator.locator('[name=height]').fill('175');
    await calculator.locator('[name=weight]').fill('75');
    await calculator.getByRole('button', { name: 'Calculate My Fitness Plan' }).click();
    await calculator.getByText('Maintenance kcal').waitFor();

    await go('/');
    await page.locator('#hero').getByRole('link', { name: 'Explore The Gym' }).click();
    await page.waitForURL('**/about');
    await page.locator('.site-header').getByRole('link', { name: 'COREXGYM home' }).click();
    await page.waitForURL(url + '/');

    await page.locator('#pricing').getByRole('button', { name: 'Annual', exact: true }).click();
    await page.locator('#pricing').getByRole('button', { name: 'Annual', exact: true, pressed: true }).waitFor();

    const facility = page.locator('#facilities');
    await facility.getByRole('button', { name: /View .* full screen/ }).first().click();
    const viewer = facility.getByRole('dialog', { name: 'Facility image viewer' });
    await viewer.getByRole('button', { name: 'Next image' }).click();
    await viewer.getByText('2 / 3').waitFor();
    await page.keyboard.press('Escape');
    await viewer.waitFor({ state: 'hidden' });

    const question = page.locator('#faq summary').first();
    await question.click();
    assert.equal(await question.evaluate(node => node.parentElement.open), true);
  });

  await step('All primary layouts fit eleven viewport widths', async () => {
    for (const width of [320,360,375,390,414,430,768,1024,1280,1440,1920]) {
      await page.setViewportSize({ width, height: 880 });
      for (const path of publicRoutes.slice(0, 15)) {
        await page.goto(url + path, { waitUntil: 'domcontentloaded' });
        const visibleWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        if (visibleWidth > width) {
          const offenders = await page.evaluate(() => [...document.querySelectorAll('main *')]
            .filter(element => element.getBoundingClientRect().right > innerWidth + 1 && !element.closest('.day-tabs'))
            .slice(0, 6).map(element => element.className || element.tagName));
          assert.fail(path + ' at ' + width + 'px overflows to ' + visibleWidth + 'px: ' + offenders.join(', '));
        }
      }
    }
  });

  await step('Motion appears on mobile and interior pages and respects reduced motion', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    try {
      await page.goto(url);
      assert.equal(await page.locator('h1').evaluate(el => getComputedStyle(el).animationName), 'motion-heading');
      if (await page.evaluate(() => CSS.supports('animation-timeline: view()'))) {
        assert.equal(await page.locator('.hero-photo').evaluate(el => getComputedStyle(el).animationName), 'motion-mobile-hero');
        const progress = () => page.locator('.site-header').evaluate(el => getComputedStyle(el, '::after').scale);
        const start = await progress();
        await page.locator('#goals').scrollIntoViewIfNeeded();
        await page.waitForFunction(value => getComputedStyle(document.querySelector('.site-header'), '::after').scale !== value, start);
        assert.equal(await page.locator('.photo-card').first().evaluate(el => getComputedStyle(el).animationName), 'motion-reveal');
        assert.equal(await page.locator('#calculator .section-heading > .eyebrow').evaluate(el => getComputedStyle(el).animationName), 'motion-type');
      }
      await page.goto(url + '/programs');
      assert.equal(await page.locator('h1').evaluate(el => getComputedStyle(el).animationName), 'motion-heading');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      assert.equal(await page.locator('h1').evaluate(el => getComputedStyle(el).animationName), 'none');
    } finally {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
    }
  });

  await step('Desktop hero raises a tile cluster and resets on pointer leave', async () => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(url);
    const hero = page.locator('.hero');
    const bounds = await hero.boundingBox();
    const y = bounds.y + 80;
    await page.mouse.move(bounds.x + 150, y);
    await page.waitForFunction(() => document.querySelector('.hero').dataset.pointerMotion === 'active');
    const firstTile = await hero.locator('.hero-tile[data-lift=high]').evaluate(el => Array.from(el.parentElement.children).indexOf(el));
    assert.ok(await hero.locator('.hero-tile[data-lift=near]').count() > 0);
    await page.mouse.move(bounds.x + 410, y);
    await page.waitForFunction(() => parseFloat(document.querySelector('.hero').style.getPropertyValue('--spot-x')) > 400);
    assert.notEqual(await hero.locator('.hero-tile[data-lift=high]').evaluate(el => Array.from(el.parentElement.children).indexOf(el)), firstTile);
    await page.mouse.move(10, 5);
    await page.waitForFunction(() => !document.querySelector('.hero').dataset.pointerMotion);
    assert.equal(await hero.locator('.hero-tile[data-lift]').count(), 0);
  });

  await step('Mobile hero raises tiles on touch and releases on scroll cancellation', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(url);
    const hero = page.locator('.hero');
    const bounds = await hero.boundingBox();
    const touch = { pointerType: 'touch', pointerId: 2, isPrimary: true, clientX: 180, clientY: bounds.y + 70 };
    await hero.dispatchEvent('pointerdown', touch);
    await hero.locator('.hero-tile[data-lift=high]').waitFor();
    await hero.dispatchEvent('pointercancel', touch);
    await hero.locator('.hero-tile[data-lift=high]').waitFor({ state: 'detached' });
  });

  await step('Home screenshots captured at 390, 768, 1280 and 1440 pixels', async () => {
    for (const width of [390,768,1280,1440]) {
      await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
      await go('/');
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
          scrollTo(0, y);
          await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        }
        scrollTo(0,0);
        await document.fonts.ready;
      });
      await page.screenshot({ path: qa + '/home-' + width + '.jpg', fullPage: true, quality: 82 });
      if (width === 390 || width === 1440) {
        await page.screenshot({ path: qa + '/home-fold-' + width + '.jpg', quality: 88 });
      }
    }
  });
  assert.deepEqual(badResponses, [], 'No missing browser assets');
  assert.deepEqual(errors, [], 'No uncaught browser errors');
  console.log('PASS no missing assets or console errors');
  await writeFile(qa + '/browser-results.json', JSON.stringify({ passed: logs, errors, badResponses }, null, 2) + '\n');
} finally {
  await browser?.close();
  database?.close();
  server.kill();
}

