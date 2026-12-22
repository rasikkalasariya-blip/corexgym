import { NextRequest, NextResponse } from 'next/server';
import { paymentMode, settleCheckout, stripeClient } from '@/lib/payments';
import type Stripe from 'stripe';

export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !paymentMode.startsWith('stripe')) return new NextResponse(null, { status: 404 });
  const signature = request.headers.get('stripe-signature');
  if (!signature) return new NextResponse(null, { status: 400 });
  let event: Stripe.Event;
  try {
    event = stripeClient().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    settleCheckout(event, event.data.object);
  }
  return NextResponse.json({ received: true });
}

