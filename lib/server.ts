import { cookies } from 'next/headers';
import { db } from './database';
import { tokenHash } from './security';
import { articles, plans, programs, trainers, type ClassSlot } from './content';

export const demo = process.env.COREX_MODE !== 'live';
export const siteUrl = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
export const timezone = process.env.BUSINESS_TIMEZONE || 'UTC';
export const sessionCookie = 'corex_session';

export function isoDay(offset = 0) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date());
  const date = new Date(parts + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function isFutureSlot(date: string, time: string) {
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
  return date > isoDay() || (date === isoDay() && time > clock);
}

export type Business = {
  address: string; phone: string; email: string; whatsapp: string;
  hours: string; maps: string; instagram: string; facebook: string;
};

export function edited<T extends object>(collection: string, id: string, fallback: T): T {
  try {
    const row = db().prepare('SELECT value FROM content WHERE collection=? AND id=?').get(collection, id);
    return row ? { ...fallback, ...JSON.parse(String(row.value)) } : fallback;
  } catch (error) {
    console.error('Database unavailable while reading content:', error);
    return fallback;
  }
}

export function businessSettings(): Business {
  return edited('business', 'main', {
    address: process.env.BUSINESS_ADDRESS || '', phone: process.env.BUSINESS_PHONE || '',
    email: process.env.BUSINESS_EMAIL || '', whatsapp: process.env.BUSINESS_WHATSAPP || '',
    hours: process.env.BUSINESS_HOURS || '', maps: process.env.BUSINESS_MAPS_URL || '',
    instagram: process.env.BUSINESS_INSTAGRAM_URL || '', facebook: process.env.BUSINESS_FACEBOOK_URL || '',
  });
}

export const catalog = () => programs.map(item => edited('programs', item.slug, item));
export const coaches = () => trainers.map(item => edited('trainers', item.slug, item));
export const posts = () => articles.map(item => edited('articles', item.slug, item));
export const pricing = () => plans.map(item => edited('plans', item.slug, item));
export const testimonial = () => edited('testimonial', 'featured', { quote: '', approved: false });

const demoSessions = [
  { name: 'Barbell Foundations', category: 'Strength', trainer: 'Marcus Vance', time: '07:00', duration: 50, capacity: 12 },
  { name: 'COREX Sweat HIIT', category: 'Conditioning', trainer: 'Sofia Alvarez', time: '12:00', duration: 45, capacity: 16 },
  { name: 'Athletic Mobility & Flow', category: 'Mobility', trainer: 'Sofia Alvarez', time: '18:30', duration: 40, capacity: 14 },
];

export function scheduleDays() {
  return Array.from({ length: 7 }, (_, offset) => isoDay(offset));
}

function seedDemoClasses(days: string[]) {
  if (!demo) return;
  const insert = db().prepare('INSERT OR IGNORE INTO classes VALUES (?,?,?,?,?,?,?,?,1)');
  for (const [dayIndex, day] of days.entries()) {
    for (const [slotIndex, details] of demoSessions.entries()) {
      if (dayIndex > 0 && (dayIndex + slotIndex) % 4 === 0) continue;
      insert.run('demo-' + day + '-' + slotIndex, details.name, details.category, details.trainer,
        day, details.time, details.duration, details.capacity);
    }
  }
}

export function classes(days = scheduleDays()) {
  try {
    seedDemoClasses(days);
    return (db().prepare(
      'SELECT c.*, c.capacity-(SELECT count(*) FROM class_bookings b WHERE b.class_id=c.id AND b.cancelled=0) AS available FROM classes c WHERE date BETWEEN ? AND ? AND demo<=? ORDER BY date, time'
    ).all(days[0], days.at(-1)!, demo ? 1 : 0) as unknown as ClassSlot[])
      .map(slot => ({ ...slot, demo: Boolean(slot.demo) }))
      .filter(slot => slot.demo || isFutureSlot(slot.date, slot.time));
  } catch (error) {
    console.error('Database unavailable while reading classes:', error);
    return [];
  }
}

export type User = { id: string; email: string; name: string; role: 'member' | 'admin' };

export async function currentUser(): Promise<User | undefined> {
  const secret = (await cookies()).get(sessionCookie)?.value;
  if (!secret) return undefined;
  return db().prepare('SELECT u.id,u.email,u.name,u.role FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token=? AND s.expires>unixepoch()')
    .get(tokenHash(secret)) as User | undefined;
}

export async function emailMessage(to: string, subject: string, message: string) {
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) return false;
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject, text: message }),
    });
    if (!response.ok) console.error('Transactional email provider returned', response.status);
    return response.ok;
  } catch {
    console.error('Transactional email provider could not be reached.');
    return false;
  }
}

