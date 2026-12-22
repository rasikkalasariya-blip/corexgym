import Stripe from 'stripe';
import { db, transaction } from './database';
import { demo } from './server';

export type Order = {
  id: string; request_id: string; plan: string; billing: 'monthly' | 'annual';
  email: string; name: string; total: number; mode: string; status: string; provider_id: string | null;
  receipt: string | null;
};

const stripeSecret = process.env.STRIPE_SECRET_KEY || '';
const configuredMode = process.env.PAYMENT_MODE || 'demo';
export const paymentMode =
  configuredMode === 'stripe' && process.env.STRIPE_WEBHOOK_SECRET && process.env.SITE_URL &&
    ((demo && stripeSecret.startsWith('sk_test_')) || (!demo && stripeSecret.startsWith('sk_live_')))
    ? (demo ? 'stripe-test' : 'stripe-live')
    : configuredMode === 'demo' && demo ? 'demo' : 'disabled';

export function stripeClient() {
  return new Stripe(stripeSecret, { maxNetworkRetries: 1, timeout: 15000 });
}

export function findOrder(id: string) {
  return db().prepare('SELECT * FROM orders WHERE id=?').get(id) as Order | undefined;
}

export function settleCheckout(event: Stripe.Event, session: Stripe.Checkout.Session) {
  if (session.payment_status !== 'paid' || session.currency !== 'usd' || session.mode !== 'payment') return;
  const orderId = session.metadata?.order_id;
  if (!orderId) return;
  transaction(() => {
    const order = findOrder(orderId);
    if (!order || order.mode !== paymentMode || order.total !== session.amount_total ||
       order.provider_id !== session.id || event.livemode !== (order.mode === 'stripe-live')) return;
    const inserted = db().prepare('INSERT OR IGNORE INTO payment_events (id) VALUES (?)').run(event.id);
    if (!inserted.changes || order.status !== 'pending') return;
    db().prepare('UPDATE orders SET status=? WHERE id=?').run('paid', order.id);
    if (order.mode !== 'stripe-live') return;
    const existing = db().prepare('SELECT max(ends) AS ends FROM memberships WHERE email=?').get(order.email);
    const start = Math.max(Math.floor(Date.now() / 1000), Number(existing?.ends ?? 0));
    const ends = start + (order.billing === 'annual' ? 365 : 30) * 86400;
    db().prepare('INSERT INTO memberships VALUES (?,?,?,?,?)').run(order.id, order.email, order.plan, start, ends);
  });
}

