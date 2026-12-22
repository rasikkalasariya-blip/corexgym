import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';
import { timezone } from '@/lib/server';

export function GET(request: NextRequest) {
  const pass = request.nextUrl.searchParams.get('pass') || '';
  if (!/^[A-Za-z0-9_-]{43}$/.test(pass)) return new NextResponse(null, { status: 404 });
  const trial = db().prepare("SELECT reference,date,time,demo FROM trials WHERE receipt=? AND status='reserved'").get(pass);
  if (!trial) return new NextResponse(null, { status: 404 });
  const day = String(trial.date).replaceAll('-', '');
  const time = String(trial.time).replace(':', '') + '00';
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const start = timezone === 'UTC' ? 'DTSTART:' + day + 'T' + time + 'Z' : 'DTSTART;TZID=' + timezone + ':' + day + 'T' + time;
  return new NextResponse([
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//COREXGYM//Trial Booking//EN','CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', 'UID:' + trial.reference + '@corexgym', 'DTSTAMP:' + stamp, start, 'DURATION:PT45M',
    'SUMMARY:' + (trial.demo ? 'COREXGYM demo trial' : 'COREXGYM free trial'),
    'DESCRIPTION:Booking reference ' + trial.reference, 'END:VEVENT','END:VCALENDAR','',
  ].join('\r\n'), { headers: {
    'Content-Type': 'text/calendar; charset=utf-8',
    'Content-Disposition': 'attachment; filename="corexgym-trial.ics"',
    'Cache-Control': 'no-store',
  } });
}

