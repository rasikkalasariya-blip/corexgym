import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, transaction } from '@/lib/database';
import { currentUser, demo, emailMessage, isFutureSlot, isoDay, pricing, sessionCookie, siteUrl } from '@/lib/server';
import { findOrder, paymentMode, stripeClient, type Order } from '@/lib/payments';
import { hashPassword, token, tokenHash, verifyPassword } from '@/lib/security';
import { goals, trialTimes } from '@/lib/content';

const email = z.email().max(254).transform(value => value.toLowerCase());
const text = (max: number) => z.string().trim().min(1).max(max);
const uuid = z.uuid();
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const receiptSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const person = z.object({ name: text(100), email });
const publicForm = person.extend({ request_id: uuid, website: z.literal('').optional() });
const consent = z.literal('on');
const password = z.string().min(12).max(128);
const safeSite = z.string().max(500).refine(value => value === '' || /^https:\/\/[a-z0-9.-]+(?:\/[^\s]*)?$/i.test(value));

class ActionError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

function ok(data: Record<string, unknown> = {}) {
  return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
}

function cookie(response: NextResponse, name: string, value: string, maxAge: number, secure: boolean) {
  response.cookies.set(name, value, { maxAge, secure, httpOnly: true, sameSite: 'lax', path: '/' });
  return response;
}

function limit(scope: string, max: number, minutes = 15) {
  const bucket = Math.floor(Date.now() / (minutes * 60000));
  const row = db().prepare(
    'INSERT INTO rate_limits VALUES (?,?,1) ON CONFLICT(scope,bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts'
  ).get(scope, bucket);
  if (Number(row?.attempts) > max) throw new ActionError('Too many requests. Please try again later.', 429);
}

function properDate(value: string) {
  const parsed = new Date(value + 'T12:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const origin = request.headers.get('origin');
  const allowed = new Set([siteUrl, ...(demo ? [request.nextUrl.origin] : [])]);
  if (!origin || !allowed.has(origin) || request.headers.get('sec-fetch-site') === 'cross-site') {
    return NextResponse.json({ error: 'This request must come from the COREXGYM website.' }, { status: 403 });
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return NextResponse.json({ error: 'Unsupported request.' }, { status: 415 });
  }

  try {
    const reader = request.body?.getReader();
    let body = '';
    let size = 0;
    if (!reader) throw new ActionError('Missing request body.');
    const decoder = new TextDecoder();
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 16000) { await reader.cancel(); throw new ActionError('Request is too large.', 413); }
      body += decoder.decode(chunk.value, { stream: true });
    }
    let data: unknown;
    try { data = JSON.parse(body + decoder.decode()); }
    catch { throw new ActionError('Invalid request body.'); }

    const secure = origin.startsWith('https://');
    const ip = process.env.TRUST_PROXY === '1' ? request.headers.get('x-real-ip') || 'unknown' : 'site';
    limit(action + ':' + tokenHash(ip), action === 'status' ? 120 : 60);

    switch (action) {
      case 'trial': {
        const form = publicForm.extend({
          phone: z.string().trim().regex(/^\+?[0-9 ().-]{7,22}$/).refine(value => value.replace(/\D/g, '').length >= 7),
          date: z.string().regex(datePattern).refine(properDate),
          time: z.enum(trialTimes), goal: z.enum(goals), experience: z.enum(['New to training', 'Some experience', 'Experienced']),
          consent,
        }).parse(data);
        const existing = db().prepare('SELECT receipt FROM trials WHERE request_id=? AND email=?').get(form.request_id, form.email);
        if (existing) return ok({ redirect: '/booking-confirmation?pass=' + existing.receipt });
        if (!isFutureSlot(form.date, form.time) || form.date > isoDay(60)) {
          throw new ActionError('Choose an available date and time within the next 60 days.');
        }
        limit('trial-email:' + tokenHash(form.email), 5);
        const id = randomUUID();
        const reference = 'CX-' + id.slice(0, 8).toUpperCase();
        const receipt = token();
        const saved = db().prepare(
          'INSERT OR IGNORE INTO trials (id,reference,receipt,request_id,name,email,phone,date,time,goal,experience,demo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)'
        ).run(id, reference, receipt, form.request_id, form.name, form.email, form.phone, form.date, form.time,
          form.goal, form.experience, demo ? 1 : 0);
        if (!saved.changes) {
          const duplicate = db().prepare('SELECT receipt FROM trials WHERE request_id=? AND email=?').get(form.request_id, form.email);
          if (duplicate) return ok({ redirect: '/booking-confirmation?pass=' + duplicate.receipt });
          throw new ActionError('A trial is already reserved with these details. Use the original booking confirmation or choose another time.', 409);
        }
        if (!demo) await emailMessage(form.email, 'Your COREXGYM trial reservation', 'Reference ' + reference + '\n' + form.date + ' at ' + form.time + '\n' + siteUrl + '/booking-confirmation?pass=' + receipt);
        return ok({ redirect: '/booking-confirmation?pass=' + receipt, conversion: !demo });
      }
      case 'contact': {
        const form = publicForm.extend({ subject: text(100), message: text(2000) }).parse(data);
        if (db().prepare('SELECT 1 FROM contacts WHERE request_id=? AND email=?').get(form.request_id, form.email)) return ok();
        limit('contact-email:' + tokenHash(form.email), 5);
        const saved = db().prepare('INSERT OR IGNORE INTO contacts (id,request_id,name,email,subject,message) VALUES (?,?,?,?,?,?)')
          .run(randomUUID(), form.request_id, form.name, form.email, form.subject, form.message);
        if (!saved.changes && !db().prepare('SELECT 1 FROM contacts WHERE request_id=? AND email=?').get(form.request_id, form.email)) {
          throw new ActionError('Unable to save the message. Refresh and try again.', 409);
        }
        return ok();
      }
      case 'class': {
        const form = publicForm.extend({ class_id: text(80) }).parse(data);
        const user = await currentUser();
        const visitor = user?.email ?? form.email;
        const result = transaction(() => {
          const slot = db().prepare('SELECT * FROM classes WHERE id=? AND demo<=?').get(form.class_id, demo ? 1 : 0);
          const retry = db().prepare('SELECT * FROM class_bookings WHERE request_id=?').get(form.request_id);
          if (retry && slot && retry.class_id === form.class_id && retry.email === visitor) return { receipt: String(retry.receipt), slot, created: false };
          if (!slot || (!slot.demo && !isFutureSlot(String(slot.date), String(slot.time)))) throw new ActionError('This class is closed.', 404);
          if (retry) throw new ActionError('Reservation details changed. Refresh to start again.', 409);
          const old = db().prepare('SELECT * FROM class_bookings WHERE class_id=? AND email=?').get(form.class_id, visitor);
          if (old && !old.cancelled) throw new ActionError('A booking already exists for this class. Use the original cancellation link or sign in.', 409);
          const count = db().prepare('SELECT count(*) AS booked FROM class_bookings WHERE class_id=? AND cancelled=0').get(form.class_id);
          if (Number(count?.booked) >= Number(slot.capacity)) throw new ActionError('This class is full. Choose another session.', 409);
          const receipt = token();
          db().prepare(`INSERT INTO class_bookings (id,class_id,user_id,name,email,receipt,request_id) VALUES (?,?,?,?,?,?,?)
            ON CONFLICT(class_id,email) DO UPDATE SET cancelled=0,receipt=excluded.receipt,user_id=excluded.user_id,name=excluded.name,request_id=excluded.request_id`)
            .run(randomUUID(), form.class_id, user?.id ?? null, user?.name ?? form.name, visitor, receipt, form.request_id);
          return { receipt, slot, created: true };
        });
        if (result.created && !result.slot.demo) await emailMessage(visitor, 'Your COREXGYM class booking', String(result.slot.name) + '\n' + siteUrl + '/schedule?reservation=' + result.receipt);
        return ok({ redirect: '/schedule?reservation=' + result.receipt + '#class-booking' });
      }
      case 'cancel-class': {
        const form = z.object({ receipt: receiptSchema }).parse(data);
        const result = db().prepare('UPDATE class_bookings SET cancelled=1 WHERE receipt=? RETURNING id').get(form.receipt);
        if (!result) throw new ActionError('The reservation could not be found.', 404);
        return ok({ redirect: '/schedule?reservation=' + form.receipt + '#class-booking' });
      }
      case 'login': {
        const form = z.object({ email, password: z.string().min(1).max(128) }).parse(data);
        limit('login-email:' + tokenHash(form.email), 8);
        const account = db().prepare('SELECT id,password,role FROM users WHERE email=?').get(form.email);
        const valid = await verifyPassword(form.password, String(account?.password ?? ('0'.repeat(32) + ':' + '0'.repeat(128))));
        if (!account || !valid) throw new ActionError('Email or password is incorrect.', 401);
        const old = request.cookies.get(sessionCookie)?.value;
        if (old) db().prepare('DELETE FROM sessions WHERE token=?').run(tokenHash(old));
        const secret = token();
        const duration = 60 * 60 * 24 * 7;
        db().prepare('INSERT INTO sessions VALUES (?,?,unixepoch()+?)').run(tokenHash(secret), account.id!, duration);
        return cookie(ok({ redirect: account.role === 'admin' ? '/admin' : '/member/dashboard' }), sessionCookie, secret, duration, secure);
      }
      case 'logout': {
        const secret = request.cookies.get(sessionCookie)?.value;
        if (secret) db().prepare('DELETE FROM sessions WHERE token=?').run(tokenHash(secret));
        return cookie(ok({ redirect: '/login' }), sessionCookie, '', 0, secure);
      }
      case 'forgot': {
        const form = z.object({ email }).parse(data);
        limit('reset-email:' + tokenHash(form.email), 4, 60);
        if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) throw new ActionError('Email delivery is unavailable. Contact the gym for account help.', 503);
        const account = db().prepare('SELECT id FROM users WHERE email=?').get(form.email);
        const order = db().prepare("SELECT name FROM orders WHERE email=? AND status='paid' AND mode='stripe-live' LIMIT 1").get(form.email);
        const secret = token();
        if (account || order) {
          const proposedPassword = account ? '' : await hashPassword(token());
          transaction(() => {
            if (!account) db().prepare('INSERT OR IGNORE INTO users (id,email,name,password,role) VALUES (?,?,?,?,?)')
              .run(randomUUID(), form.email, String(order?.name ?? 'Member'), proposedPassword, 'member');
            const id = String(db().prepare('SELECT id FROM users WHERE email=?').get(form.email)?.id);
            db().prepare('DELETE FROM password_resets WHERE user_id=?').run(id);
            db().prepare('INSERT INTO password_resets VALUES (?,?,unixepoch()+1800)').run(tokenHash(secret), id);
          });
          await emailMessage(form.email, 'Set your COREXGYM password', siteUrl + '/forgot-password?token=' + secret);
        }
        return ok();
      }
      case 'reset': {
        const form = z.object({ token: receiptSchema, password }).parse(data);
        const newHash = await hashPassword(form.password);
        transaction(() => {
          const row = db().prepare('DELETE FROM password_resets WHERE token=? AND expires>unixepoch() RETURNING user_id').get(tokenHash(form.token));
          if (!row) throw new ActionError('This link is invalid or expired.');
          db().prepare('UPDATE users SET password=? WHERE id=?').run(newHash, row.user_id!);
          db().prepare('DELETE FROM sessions WHERE user_id=?').run(row.user_id!);
          db().prepare('DELETE FROM password_resets WHERE user_id=?').run(row.user_id!);
        });
        return ok({ redirect: '/login?reset=1' });
      }
      case 'checkout': {
        if (paymentMode === 'disabled') throw new ActionError('Checkout is currently unavailable.', 503);
        const form = publicForm.extend({ plan: text(30), billing: z.enum(['monthly', 'annual']), consent }).parse(data);
        const plan = pricing().find(item => item.slug === form.plan);
        if (!plan) throw new ActionError('Choose a membership plan.');
        const total = plan[form.billing] * (form.billing === 'annual' ? 1200 : 100);
        const correctOrder = (order: Order | undefined): order is Order => !!order && order.email === form.email &&
          order.name === form.name && order.plan === form.plan && order.billing === form.billing && order.mode === paymentMode;
        const order = transaction(() => {
          const existing = db().prepare('SELECT * FROM orders WHERE request_id=?').get(form.request_id) as Order | undefined;
          if (correctOrder(existing)) {
            if (existing.total !== total) throw new ActionError('The price changed. Reload checkout to review the new amount.', 409);
            if (!existing.receipt) {
              db().prepare('UPDATE orders SET receipt=? WHERE id=?').run(tokenHash(form.request_id), existing.id);
              return findOrder(existing.id)!;
            }
            return existing;
          }
          if (existing) throw new ActionError('Your checkout details changed. Reload to start a new checkout.', 409);
          const id = randomUUID();
          db().prepare('INSERT INTO orders (id,request_id,plan,billing,name,email,total,mode,status,receipt) VALUES (?,?,?,?,?,?,?,?,?,?)')
            .run(id, form.request_id, form.plan, form.billing, form.name, form.email, total, paymentMode, paymentMode === 'demo' ? 'test-complete' : 'pending', tokenHash(form.request_id));
          return findOrder(id)!;
        });
        const receipt = '/checkout?order=' + order.id;
        const respond = (redirect: string) => cookie(ok({ redirect }), 'corex_order', form.request_id, 86400, secure);
        if (paymentMode === 'demo' || order.status === 'paid') return respond(receipt);
        const stripe = stripeClient();
        const session = order.provider_id
          ? await stripe.checkout.sessions.retrieve(order.provider_id)
          : await stripe.checkout.sessions.create({
            mode: 'payment', customer_email: form.email, billing_address_collection: 'required',
            metadata: { order_id: order.id },
            line_items: [{ price_data: { currency: 'usd', unit_amount: order.total, product_data: { name: 'COREXGYM ' + plan.name + ' ' + form.billing + ' pass' } }, quantity: 1 }],
            success_url: siteUrl + receipt, cancel_url: siteUrl + '/checkout?plan=' + plan.slug + '&billing=' + form.billing,
          }, { idempotencyKey: order.id });
        db().prepare('UPDATE orders SET provider_id=? WHERE id=? AND provider_id IS NULL').run(session.id, order.id);
        if (session.status === 'expired') throw new ActionError('The payment session expired. Reload checkout to begin again.', 409);
        return respond(session.url ?? receipt);
      }
      case 'status': {
        const form = z.object({ order: uuid, claim: z.boolean().optional() }).parse(data);
        const order = findOrder(form.order);
        const receipt = request.cookies.get('corex_order')?.value;
        if (!order || !receipt || order.receipt !== tokenHash(receipt)) throw new ActionError('Order not found.', 404);
        const claimed = form.claim && order.mode === 'stripe-live' && order.status === 'paid' &&
          db().prepare('UPDATE orders SET purchase_reported=1 WHERE id=? AND purchase_reported=0').run(order.id).changes > 0;
        return ok({ status: order.status, purchase: Boolean(claimed) });
      }
      case 'admin': {
        const user = await currentUser();
        if (user?.role !== 'admin') throw new ActionError('Administrator access required.', 403);
        const form = z.object({ collection: z.enum(['plans','programs','trainers','articles','testimonial','business','classes','trials']), id: text(100), value: z.unknown() }).parse(data);
        if (form.collection === 'classes') {
          const slot = z.object({ name: text(120), category: text(40), trainer: text(100), date: z.string().regex(datePattern).refine(properDate),
            time: z.string().regex(timePattern), duration: z.number().int().min(5).max(240), capacity: z.number().int().min(1).max(500),
          }).parse(form.value);
          transaction(() => {
            const count = db().prepare('SELECT count(*) AS value FROM class_bookings WHERE class_id=? AND cancelled=0').get(form.id);
            if (Number(count?.value) > slot.capacity) throw new ActionError('Capacity cannot be lower than active bookings.', 409);
            db().prepare(`INSERT INTO classes (id,name,category,trainer,date,time,duration,capacity,demo) VALUES (?,?,?,?,?,?,?,?,0)
              ON CONFLICT(id) DO UPDATE SET name=excluded.name,category=excluded.category,trainer=excluded.trainer,
              date=excluded.date,time=excluded.time,duration=excluded.duration,capacity=excluded.capacity`)
              .run(form.id, slot.name, slot.category, slot.trainer, slot.date, slot.time, slot.duration, slot.capacity);
          });
          return ok();
        }
        if (form.collection === 'trials') {
          const value = z.object({ status: z.enum(['reserved','completed','cancelled']) }).parse(form.value);
          if (!db().prepare('UPDATE trials SET status=? WHERE id=?').run(value.status, form.id).changes) throw new ActionError('Trial not found.', 404);
          return ok();
        }
        const schemas = {
          plans: z.object({ monthly: z.number().int().min(1).max(9999), annual: z.number().int().min(1).max(9999), description: text(300), features: z.array(text(150)).min(1).max(12) }),
          programs: z.object({ title: text(100), name: text(100), description: text(300), benefit: text(1600), audience: text(800) }),
          trainers: z.object({ name: text(100), role: text(100), description: text(1200) }),
          articles: z.object({ title: text(120), description: text(400), sections: z.array(z.tuple([text(150), text(1800)])).min(1).max(10) }),
          business: z.object({ address: z.string().max(250), email: z.union([email, z.literal('')]), phone: z.string().regex(/^(?:\+?[0-9 ()-]{7,25})?$/),
            whatsapp: z.string().regex(/^(?:[1-9][0-9]{6,14})?$/), hours: z.string().max(250), maps: safeSite, instagram: safeSite, facebook: safeSite }),
          testimonial: z.object({ quote: z.string().max(1000), approved: z.boolean() }),
        };
        const value = schemas[form.collection].parse(form.value);
        db().prepare('INSERT INTO content VALUES (?,?,?) ON CONFLICT(collection,id) DO UPDATE SET value=excluded.value')
          .run(form.collection, form.id, JSON.stringify(value));
        return ok();
      }
      default: throw new ActionError('Action not found.', 404);
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const field = String(error.issues[0]?.path[0] ?? '').replaceAll('_', ' ');
      return NextResponse.json({ error: field ? 'Check the ' + field + ' field.' : 'Check the submitted information.' }, { status: 400 });
    }
    if (error instanceof ActionError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('COREXGYM action failed:', action, (error as Error).name);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}

