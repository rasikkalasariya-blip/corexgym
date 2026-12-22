import { cookies } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { randomUUID } from 'node:crypto';
import { CalendarDays, CheckCircle2, Dumbbell, ShieldCheck, Users } from 'lucide-react';
import { db } from '@/lib/database';
import { businessSettings, catalog, classes, coaches, currentUser, demo, isoDay, posts, pricing, scheduleDays, testimonial, timezone } from '@/lib/server';
import { findOrder, paymentMode } from '@/lib/payments';
import { dateLabel, money, type Billing } from '@/lib/content';
import { AdminEditor, CheckoutForm, ClassCancel, ClassForm, PaymentStatus, SignOut, TrialForm } from './forms';
import { DateBadge, Schedule } from './interactive';
import { tokenHash } from '@/lib/security';
import { Cta, PageHeading, Photo } from './ui';

const receiptPattern = /^[A-Za-z0-9_-]{43}$/;

export function TrialPage({ goal }: { goal?: string }) {
  const business = businessSettings();
  return <section className="section"><div className="wrap flow-grid trial-grid">
    <div>
      <p className="eyebrow">Zero-Obligation First Visit</p>
      <h1>Claim Your <span className="accent">Free Trial</span> Pass.</h1>
      <p className="intro">Take a look around, meet a coach and experience a session built around where you are today.</p>
      <div className="panel visit-includes">
        <h2>What Your Free Pass Includes</h2>
        <ul><li><Dumbbell />Access to the training floor</li><li><Users />A first-visit coaching introduction</li><li><ShieldCheck />A chance to find the right program for you</li></ul>
      </div>
      <div className="trial-image"><Photo name="gym-interior" alt="Racks and equipment on the COREXGYM training floor" /></div>
      {business.whatsapp && <Cta href={'https://wa.me/' + business.whatsapp} kind="text">Ask About Your Trial on WhatsApp</Cta>}
    </div>
    <TrialForm today={isoDay()} lastDay={isoDay(60)} goal={goal} demo={demo} />
  </div></section>;
}

export function ConfirmationPage({ pass = '' }: { pass?: string }) {
  const trial = receiptPattern.test(pass) ? db().prepare('SELECT reference,date,time,goal,status,demo FROM trials WHERE receipt=?').get(pass) : undefined;
  return <section className="section centered-shell"><div className="panel receipt-panel">
    {trial ? <>
      <CheckCircle2 className="receipt-icon" size={52} aria-hidden />
      <p className="eyebrow">{trial.demo ? 'Demo Reservation' : 'Trial Pass'}</p>
      <h1>{trial.status === 'cancelled' ? 'Your Trial Was Cancelled.' : trial.status === 'completed' ? 'Your Trial Is Complete.' : 'You Are Booked In.'}</h1>
      <p>{trial.demo ? 'Your demo booking was saved.' : 'Keep your booking reference handy for your visit.'}</p>
      <dl className="receipt-details"><div><dt>Booking reference</dt><dd>{String(trial.reference)}</dd></div>
        <div><dt>Visit</dt><dd>{dateLabel(String(trial.date))} · {String(trial.time)} ({timezone})</dd></div>
        <div><dt>Goal</dt><dd>{String(trial.goal)}</dd></div>
      </dl>
      <div className="actions">
        {trial.status === 'reserved' && <a className="button primary" href={'/api/calendar?pass=' + pass}><CalendarDays size={18} />Add to Calendar</a>}
        <Cta href="/" kind="secondary">Back to Home</Cta>
      </div>
    </> : <>
      <h1>Find Your Trial Pass</h1><p>Open the confirmation link from your reservation or make a new booking.</p>
      <Cta href="/free-trial">Reserve a Free Trial</Cta>
    </>}
  </div></section>;
}

export async function CheckoutPage({ plan, billing, order }: { plan?: string; billing?: string; order?: string }) {
  const receipt = (await cookies()).get('corex_order')?.value;
  const stored = order && receipt ? findOrder(order) : undefined;
  const matchingOrder = stored && receipt && stored.receipt === tokenHash(receipt) ? stored : undefined;
  if (order) return <section className="section centered-shell"><div className="panel receipt-panel">
    {matchingOrder ? <>
      <p className="eyebrow">Order Summary</p><h1>Membership Receipt</h1>
      <PaymentStatus order={matchingOrder.id} initial={matchingOrder.status} total={matchingOrder.total} live={matchingOrder.mode === 'stripe-live'} />
      <dl className="receipt-details">
        <div><dt>Plan</dt><dd>{matchingOrder.plan}</dd></div>
        <div><dt>Access period</dt><dd>{matchingOrder.billing === 'annual' ? '1 year' : '1 month'}</dd></div>
        <div><dt>Total</dt><dd>{money(matchingOrder.total / 100)} USD</dd></div>
      </dl>
      <div className="actions"><Cta href="/membership" kind="secondary">Back to Memberships</Cta>
        {matchingOrder.mode === 'stripe-live' && <Cta href="/forgot-password">Set Up Member Access</Cta>}
      </div>
    </> : <><h1>Order Unavailable</h1><p>Open this receipt in the browser where you started checkout.</p><Cta href="/membership">Explore Memberships</Cta></>}
  </div></section>;
  const choices = pricing();
  const selected = choices.find(item => item.slug === plan) ?? (plan ? undefined : choices.find(item => item.recommended));
  const period: Billing = billing === 'annual' ? 'annual' : 'monthly';
  return <>
    <PageHeading tag="Membership Checkout" title="Complete Your Membership">Review your selected plan and payment total.</PageHeading>
    <section className="section compact"><div className="wrap">
      {selected ? <CheckoutForm plan={selected} billing={period} mode={paymentMode} /> : <Cta href="/membership">Choose a Membership</Cta>}
    </div></section>
  </>;
}

export function SchedulePage({ classId, reservation }: { classId?: string; reservation?: string }) {
  const days = scheduleDays();
  const slots = classes(days);
  const slot = slots.find(item => item.id === classId);
  const booking = reservation && receiptPattern.test(reservation) ? db().prepare(
    'SELECT c.name,c.date,c.time,c.demo,b.cancelled FROM class_bookings b JOIN classes c ON c.id=b.class_id WHERE b.receipt=? AND c.demo<=?'
  ).get(reservation, demo ? 1 : 0) : undefined;
  return <>
    <PageHeading tag="Group Classes" title={<>Group Class <span className="accent">Schedule</span></>}>Choose a session, see your coach and reserve a spot.</PageHeading>
    <section className="section light"><div className="wrap">
      {(classId || reservation) && <div className="panel flow-panel booking-panel dark-panel" id="class-booking">
        {booking ? <>
          <p className="eyebrow">{booking.demo ? 'Demo Class' : 'Class Booking'}</p>
          <h2>{booking.cancelled ? 'Reservation Cancelled' : 'Reservation Confirmed'}</h2><h3>{String(booking.name)}</h3>
          <DateBadge date={String(booking.date)} time={String(booking.time)} />
          {!booking.cancelled && <ClassCancel receipt={reservation!} />}
        </> : slot ? <>
          <p className="eyebrow">{slot.demo ? 'Demo Class' : 'Reserve Your Spot'}</p><h2>{slot.name}</h2>
          <DateBadge date={slot.date} time={slot.time} />
          <p>{slot.trainer} · {slot.duration} min</p>
          {slot.available ? <ClassForm id={slot.id} /> : <p role="status">This class is full.</p>}
        </> : <p role="status">This reservation or class could not be found.</p>}
      </div>}
      <Schedule slots={slots} days={days} />
    </div></section>
  </>;
}

export async function MemberPage() {
  const user = await currentUser();
  if (!user) redirect('/login');
  const reservations = db().prepare(
    'SELECT c.name,c.date,c.time,c.demo,b.receipt FROM class_bookings b JOIN classes c ON c.id=b.class_id WHERE b.email=? AND b.cancelled=0 AND c.date>=? AND c.demo<=? ORDER BY c.date,c.time'
  ).all(user.email, isoDay(), demo ? 1 : 0);
  const memberships = db().prepare('SELECT plan,starts,ends FROM memberships WHERE email=? AND ends>unixepoch() ORDER BY starts').all(user.email);
  return <><PageHeading tag="Member Dashboard" title={'Welcome, ' + user.name} />
    <section className="section compact"><div className="wrap flow-grid">
      <div className="panel flow-panel"><h2>Your Classes</h2>
        {reservations.length ? reservations.map(row => <div className="dashboard-row" key={String(row.receipt)}>
          <h3>{String(row.name)}</h3><DateBadge date={String(row.date)} time={String(row.time)} />
          <Cta href={'/schedule?reservation=' + row.receipt + '#class-booking'} kind="text">Manage Booking</Cta>
        </div>) : <p>No upcoming class reservations.</p>}
        <Cta href="/schedule" kind="secondary">Find a Class</Cta>
      </div><div className="panel flow-panel"><h2>Your Membership</h2>
        {memberships.length ? memberships.map(row => <p key={String(row.starts)}>{String(row.plan)} · {new Date(Number(row.starts) * 1000).toLocaleDateString('en')} to {new Date(Number(row.ends) * 1000).toLocaleDateString('en')}</p>) : <p>No active or scheduled membership.</p>}
        <SignOut />
      </div>
    </div></section></>;
}

export async function AdminPage() {
  const user = await currentUser();
  if (!user) redirect('/login');
  if (user.role !== 'admin') redirect('/member/dashboard');
  const trials = db().prepare('SELECT id,reference,name,email,phone,date,time,status FROM trials ORDER BY created_at DESC LIMIT 100').all();
  const contacts = db().prepare('SELECT id,name,email,subject,message FROM contacts ORDER BY created_at DESC LIMIT 100').all();
  const bookings = db().prepare('SELECT b.id,b.name,b.email,b.cancelled,c.name AS session,c.date,c.time FROM class_bookings b JOIN classes c ON c.id=b.class_id ORDER BY b.created_at DESC LIMIT 100').all();
  const edits = [
    { title: 'Business settings', collection: 'business', id: 'main', value: businessSettings() },
    { title: 'Featured testimonial', collection: 'testimonial', id: 'featured', value: testimonial() },
    { title: 'Add a class', collection: 'classes', id: randomUUID(), value: { name: '', category: '', trainer: '', date: isoDay(1), time: '09:00', duration: 45, capacity: 12 } },
    ...db().prepare('SELECT * FROM classes WHERE demo=0 AND date>=? ORDER BY date LIMIT 100').all(isoDay()).map(row => ({
      title: 'Class: ' + row.name, collection: 'classes', id: String(row.id), value: row,
    })),
    ...pricing().map(({ slug, name, monthly, annual, description, features }) => ({ title: 'Plan: ' + name, collection: 'plans', id: slug, value: { monthly, annual, description, features } })),
    ...catalog().map(({ slug, name, title, description, benefit, audience }) => ({ title: 'Program: ' + name, collection: 'programs', id: slug, value: { name, title, description, benefit, audience } })),
    ...coaches().map(({ slug, name, role, description }) => ({ title: 'Coach: ' + name, collection: 'trainers', id: slug, value: { name, role, description } })),
    ...posts().map(({ slug, title, description, sections }) => ({ title: 'Article: ' + title, collection: 'articles', id: slug, value: { title, description, sections } })),
  ];
  return <><PageHeading tag="Administration" title="COREXGYM Dashboard" />
    <section className="section compact"><div className="wrap admin">
      <div className="actions"><Link className="button secondary" href="/api/admin/export" prefetch={false} download>Export Leads</Link><SignOut /></div>
      <div className="grid three">
        <div className="panel flow-panel"><h2>Trials</h2>{!trials.length && <p>No reservations yet.</p>}
          {trials.map(row => <details key={String(row.id)}><summary>{String(row.reference)} · {String(row.name)}</summary>
            <p>{String(row.email)} · {String(row.phone)}</p><p>{String(row.date)} {String(row.time)} · {String(row.status)}</p>
            <AdminEditor collection="trials" id={String(row.id)} value={{ status: row.status }} /></details>)}
        </div>
        <div className="panel flow-panel"><h2>Contact Leads</h2>{!contacts.length && <p>No messages yet.</p>}
          {contacts.map(row => <details key={String(row.id)}><summary>{String(row.subject)} · {String(row.name)}</summary>
            <p>{String(row.email)}</p><p>{String(row.message)}</p></details>)}
        </div>
        <div className="panel flow-panel"><h2>Class Bookings</h2>{!bookings.length && <p>No class bookings yet.</p>}
          {bookings.map(row => <details key={String(row.id)}><summary>{String(row.session)} · {String(row.name)}</summary>
            <p>{String(row.email)}</p><p>{String(row.date)} {String(row.time)} · {row.cancelled ? 'Cancelled' : 'Reserved'}</p></details>)}
        </div>
      </div>
      <div className="panel flow-panel"><h2>Manage Site Content</h2>
        {edits.map(edit => <details key={edit.collection + edit.id}><summary>{edit.title}</summary>
          <AdminEditor collection={edit.collection} id={edit.id} value={edit.value} /></details>)}
      </div>
    </div></section></>;
}

