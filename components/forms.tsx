'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, CheckCircle, CreditCard, LockKeyhole } from 'lucide-react';
import Link from 'next/link';
import { goals, money, trialTimes, type Billing, type Plan } from '@/lib/content';
import { Cta } from './ui';
import { track } from './analytics';

async function actionRequest(action: string, data: Record<string, unknown>) {
  const response = await fetch('/api/action/' + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'The request could not be saved.');
  return result;
}

function ActionForm({ action, children, button, success, hidden = {}, placement }: {
  action: string; children?: ReactNode; button: string; success?: string; hidden?: Record<string, string>; placement?: string;
}) {
  const requestId = useRef('');
  const inFlight = useRef(false);
  const started = useRef(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [complete, setComplete] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    setNotice('');
    setPending(true);
    inFlight.current = true;
    requestId.current ||= crypto.randomUUID();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (action === 'trial') track('trial_form_submit', { placement: placement ?? 'trial_page' });
    try {
      const result = await actionRequest(action, { ...data, ...hidden, request_id: requestId.current });
      if (action === 'trial' && result.conversion) track('trial_booking_success');
      if (action === 'contact') track('contact_form_submit');
      if (action === 'class') track('class_booking');
      if (result.redirect) {
        const destination = new URL(result.redirect, location.href);
        if (destination.href === location.href) location.reload();
        else location.assign(destination.href);
      } else setComplete(true);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }
  if (complete) return <p className="success" role="status"><CheckCircle size={19} />{success ?? 'Saved.'}</p>;
  return <form onSubmit={submit} onFocus={() => {
    if (action === 'trial' && !started.current) {
      started.current = true;
      track('trial_form_start', { placement: placement ?? 'trial_page' });
    }
  }}>
    {['trial', 'contact', 'class', 'checkout'].includes(action) && <label className="honey" aria-hidden="true">Leave this blank<input name="website" tabIndex={-1} autoComplete="off" /></label>}
    {children}
    {notice && <p className="error" role="alert">{notice}</p>}
    <button className={'button full ' + (action === 'logout' ? 'secondary' : 'primary')} disabled={pending || undefined}>
      {pending ? 'Please wait…' : button}{!pending && <ArrowRight size={18} />}
    </button>
  </form>;
}

function PersonFields() {
  return <>
    <label>Full name<input name="name" autoComplete="name" required maxLength={100} placeholder="Alex Rivera" /></label>
    <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="alex@example.com" /></label>
  </>;
}

export function TrialForm({ today, lastDay, goal, demo }: { today: string; lastDay: string; goal?: string; demo: boolean }) {
  return <div className="panel flow-panel">
    <h2>Reserve Your Visit</h2>
    <p>{demo ? 'Preview mode. Your form is saved as a demo reservation.' : 'Choose your preferred time for a first visit.'}</p>
    <ActionForm action="trial" button="Confirm Free Trial Pass">
      <div className="form-grid">
        <PersonFields />
        <label>Phone / WhatsApp<input name="phone" type="tel" autoComplete="tel" required maxLength={22} placeholder="+1 555 000 0000" /></label>
        <label>Primary fitness goal<select name="goal" required defaultValue={goals.find(value => value === goal) ?? ''}>
          <option value="" disabled>Select a goal</option>{goals.map(value => <option key={value}>{value}</option>)}
        </select></label>
        <label>Experience level<select name="experience" defaultValue="New to training"><option>New to training</option><option>Some experience</option><option>Experienced</option></select></label>
        <label>Preferred date<input name="date" type="date" required min={today} max={lastDay} /></label>
        <label>Preferred time<select name="time" required defaultValue=""><option value="" disabled>Select a time</option>
          {trialTimes.map(value => <option key={value}>{value}</option>)}
        </select></label>
      </div>
      <label className="checkbox"><input type="checkbox" name="consent" required /><span>I agree to the use of my details for this booking as described in the <Link href="/privacy-policy">Privacy Policy</Link>.</span></label>
    </ActionForm>
    <p className="microcopy"><LockKeyhole size={14} /> Your details are used to arrange your visit.</p>
  </div>;
}

export function ContactForm() {
  return <div className="panel flow-panel"><h2>Send A Message</h2>
    <ActionForm action="contact" button="Send Message" success="Your message has been saved for the COREXGYM team.">
      <div className="form-grid"><PersonFields /><label className="span-all">Subject<input name="subject" maxLength={100} required placeholder="How can we help?" /></label>
        <label className="span-all">Your message<textarea name="message" rows={5} maxLength={2000} required /></label>
      </div>
    </ActionForm>
  </div>;
}

export function CheckoutForm({ plan, billing, mode }: { plan: Plan; billing: Billing; mode: string }) {
  const total = plan[billing] * (billing === 'annual' ? 12 : 1);
  return <div className="flow-grid checkout-grid">
    <div className="panel flow-panel"><h2>Member &amp; Payment</h2>
      <p>{mode === 'demo' ? 'Demo checkout. No money will be collected.' : mode === 'stripe-test' ? 'Stripe test checkout. Use Stripe test card details.' : mode === 'disabled' ? 'Checkout is unavailable while payment configuration is pending.' : 'Complete payment on Stripe’s secure checkout page.'}</p>
      {mode !== 'disabled' && <ActionForm action="checkout" button={(mode === 'demo' ? 'Complete Test Checkout' : 'Continue to Secure Payment') + ' — ' + money(total)}
        hidden={{ plan: plan.slug, billing }}>
        <div className="form-grid"><PersonFields /></div>
        <h3>Payment Method</h3><p className="payment-method"><CreditCard size={20} />{mode === 'demo' ? 'Demo payment' : 'Stripe hosted checkout'}</p>
        <label className="checkbox"><input type="checkbox" name="consent" required /><span>I accept the <Link href="/terms">Terms &amp; Conditions</Link> and <Link href="/privacy-policy">Privacy Policy</Link>.</span></label>
      </ActionForm>}
    </div>
    <aside className="panel flow-panel"><p className="eyebrow">Order Summary</p><h2>{plan.name}</h2><p>{plan.description}</p>
      <ul className="check-list">{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
      <dl className="receipt-details">
        <div><dt>Access period</dt><dd>{billing === 'annual' ? '1 year' : '1 month'}</dd></div>
        <div><dt>Billing</dt><dd>One-time payment</dd></div>
        <div><dt>Total (USD)</dt><dd>{money(total)}</dd></div>
      </dl>
      <Cta href="/membership" kind="text">Change Membership</Cta>
    </aside>
  </div>;
}

export function ClassForm({ id }: { id: string }) {
  return <ActionForm action="class" button="Reserve My Spot" hidden={{ class_id: id }}><div className="form-grid"><PersonFields /></div></ActionForm>;
}

export function ClassCancel({ receipt }: { receipt: string }) {
  return <ActionForm action="cancel-class" button="Cancel Class Reservation" hidden={{ receipt }} />;
}

export function LoginForm({ reset }: { reset: boolean }) {
  return <div className="panel flow-panel">
    <h1>Sign In To COREXGYM</h1><p>Access your bookings and membership.</p>
    {reset && <p className="success" role="status">Your password has been updated.</p>}
    <ActionForm action="login" button="Sign In">
      <label>Email address<input type="email" name="email" autoComplete="username" required /></label>
      <label>Password<input type="password" name="password" autoComplete="current-password" maxLength={128} required /></label>
    </ActionForm>
    <Link className="inline-button" href="/forgot-password">Forgot password?</Link>
  </div>;
}

export function ResetForm({ token }: { token?: string }) {
  return <div className="panel flow-panel"><h1>{token ? 'Set Your Password' : 'Reset Your Password'}</h1>
    <p>{token ? 'Choose a password with at least 12 characters.' : 'Enter your member email to request a secure reset link.'}</p>
    {token ? <ActionForm action="reset" button="Update Password" hidden={{ token }}>
      <label>New password<input type="password" name="password" required minLength={12} maxLength={128} autoComplete="new-password" /></label>
    </ActionForm> : <ActionForm action="forgot" button="Request Reset Link" success="If this email has an account, a reset link will be sent.">
      <label>Email address<input type="email" name="email" required autoComplete="email" /></label>
    </ActionForm>}
    <Link className="inline-button" href="/login">Back to sign in</Link>
  </div>;
}

export function SignOut() {
  return <ActionForm action="logout" button="Sign Out" />;
}

export function AdminEditor({ collection, id, value }: { collection: string; id: string; value: object }) {
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(false);
  return <form onSubmit={async event => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setPending(true);
    setNotice('');
    try {
      await actionRequest('admin', { collection, id, value: JSON.parse(String(fields.get('json'))) });
      setNotice('Saved.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to save.');
    } finally {
      setPending(false);
    }
  }}>
    <label>Values<textarea className="editor" name="json" rows={6} defaultValue={JSON.stringify(value, null, 2)} required /></label>
    <button className="button secondary" disabled={pending}>{pending ? 'Saving…' : 'Save Changes'}</button>
    {notice && <p role="status">{notice}</p>}
  </form>;
}

export function PaymentStatus({ order, initial, total, live }: { order: string; initial: string; total: number; live: boolean }) {
  const [state, setState] = useState(initial);
  useEffect(() => {
    if (initial === 'test-complete') return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    let attempts = 0;
    async function refresh() {
      attempts++;
      try {
        const claim = live && localStorage.getItem('corex-analytics') === 'yes';
        const result = await actionRequest('status', { order, claim });
        if (result.purchase) track('purchase', { value: total / 100, currency: 'USD', event_id: order });
        if (cancelled) return;
        setState(result.status);
        if (result.status === 'pending' && attempts < 10) timer = setTimeout(refresh, 2000);
      } catch {
        if (!cancelled && attempts < 10) timer = setTimeout(refresh, 2000);
      }
    }
    void refresh();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [order, initial, total, live]);
  return <p className={state === 'pending' ? '' : 'success'} aria-live="polite">
    {state === 'pending' ? 'Awaiting payment verification. Refresh this receipt to check again.'
      : state === 'test-complete' ? 'Demo checkout complete. No payment was collected and no membership was activated.'
      : live ? 'Payment verified. Your membership period has been recorded.' : 'Stripe test payment verified. No live membership was activated.'}
  </p>;
}

