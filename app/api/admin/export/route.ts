import { db } from '@/lib/database';
import { currentUser } from '@/lib/server';

function csvCell(value: unknown) {
  const content = String(value ?? '');
  const safe = /^[\s]*[=+\-@]/.test(content) || /^[\t\r\n]/.test(content) ? "'" + content : content;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export async function GET() {
  if ((await currentUser())?.role !== 'admin') return new Response(null, { status: 403 });
  const rows = db().prepare(`SELECT 'trial' AS source,name,email,phone,goal AS topic,date AS visit FROM trials
    UNION ALL SELECT 'contact',name,email,'',subject,'' FROM contacts`).all();
  const fields = ['source','name','email','phone','topic','visit'];
  const body = [fields.join(','), ...rows.map(row => fields.map(name => csvCell(row[name])).join(','))].join('\r\n');
  return new Response(body, { headers: {
    'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="corexgym-leads.csv"',
    'Cache-Control': 'no-store',
  } });
}

