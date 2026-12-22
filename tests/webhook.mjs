import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import Stripe from 'stripe';

const port = Number(process.env.COREX_TEST_WEBHOOK_PORT || 4316);
const url = 'http://localhost:' + port;
const databasePath = resolve('.data', 'webhook-' + randomUUID() + '.sqlite');
const secret = 'whsec_local_fixture_' + randomUUID();
const key = 'sk_test_local_fixture';
const stripe = new Stripe(key);
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', 'localhost', '--port', String(port)], {
  env: { ...process.env, COREX_MODE: 'demo', PAYMENT_MODE: 'stripe', SITE_URL: url, DATABASE_PATH: databasePath,
    STRIPE_SECRET_KEY: key, STRIPE_WEBHOOK_SECRET: secret, NEXT_TELEMETRY_DISABLED: '1' },
  stdio: 'inherit', windowsHide: true,
});
let db;
try {
  for (let attempt = 0; attempt < 80; attempt++) {
    if (await fetch(url).then(response => response.ok).catch(() => false)) break;
    if (attempt === 79 || server.exitCode !== null) throw new Error('The test server did not start.');
    await new Promise(done => setTimeout(done, 250));
  }
  db = new DatabaseSync(databasePath);
  const id = randomUUID();
  const sessionId = 'cs_test_local_fixture';
  db.prepare("INSERT INTO orders (id,request_id,plan,billing,name,email,total,mode,status,provider_id) VALUES (?,?,'performance','annual','QA Buyer','qa@example.test',130800,'stripe-test','pending',?)")
    .run(id, randomUUID(), sessionId);
  const event = {
    id: 'evt_test_fixture', type: 'checkout.session.completed', livemode: false,
    data: { object: { id: sessionId, mode: 'payment', currency: 'usd', amount_total: 130800,
      payment_status: 'paid', metadata: { order_id: id } } },
  };
  const signed = (payload, signingSecret) => stripe.webhooks.generateTestHeaderString({ payload, secret: signingSecret });
  function send(eventBody, signingSecret = secret) {
    const payload = JSON.stringify(eventBody);
    return fetch(url + '/api/stripe/webhook', {
      method: 'POST', body: payload, headers: { 'Content-Type': 'application/json', 'Stripe-Signature': signed(payload, signingSecret) },
    });
  }
  const status = () => db.prepare('SELECT status FROM orders WHERE id=?').get(id).status;
  assert.equal((await send(event, 'whsec_unrelated_fixture')).status, 400);
  assert.equal(status(), 'pending');
  assert.equal((await send({ ...event, data: { object: { ...event.data.object, amount_total: 1 } } })).status, 200);
  assert.equal(status(), 'pending');
  assert.equal((await send(event)).status, 200);
  assert.equal(status(), 'paid');
  assert.equal((await send(event)).status, 200);
  assert.equal(db.prepare('SELECT count(*) AS total FROM payment_events').get().total, 1);
  assert.equal(db.prepare('SELECT count(*) AS total FROM memberships').get().total, 0);
  console.log('PASS Stripe webhook fixture: signature, amount, idempotency and test-mode isolation');
} finally {
  db?.close();
  server.kill();
}

