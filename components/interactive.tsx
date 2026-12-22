'use client';

import { useRef, useState, type ReactNode, type TouchEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Clock, Expand, X } from 'lucide-react';
import { Cta, Photo } from './ui';
import { dateLabel, money, facilities, type Plan, type Billing, type ClassSlot } from '@/lib/content';
import { track } from './analytics';

export function FilteredCards({ items, label, levels }: {
  items: { category: string; level?: string; content: ReactNode; key: string }[]; label: string; levels?: boolean;
}) {
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const categories = ['All', ...new Set(items.map(item => item.category))];
  const visible = items.filter(item => (category === 'All' || category === item.category) && (level === 'All' || level === item.level));
  return <>
    <div className="filter-bar">
      <div className="filter-tabs" aria-label={label}>{categories.map(value => <button type="button" key={value}
        aria-pressed={value === category} onClick={() => setCategory(value)}>{value}</button>)}</div>
      {levels && <label className="filter-select">Experience<select value={level} onChange={event => setLevel(event.target.value)}>
        <option value="All">All levels</option><option value="Beginner friendly">Beginner friendly</option>
      </select></label>}
    </div>
    <div className="grid two filtered-grid" key={category + level}>
      {visible.map(item => <div key={item.key}>{item.content}</div>)}
    </div>
    {visible.length === 0 && <p role="status">No results match these filters.</p>}
  </>;
}

export function Pricing({ plans, preview }: { plans: Plan[]; preview: boolean }) {
  const [billing, setBilling] = useState<Billing>('monthly');
  return <>
    <div className="price-toolbar">
      <div className="segmented" aria-label="Billing frequency">
        <button type="button" aria-pressed={billing === 'monthly'} onClick={() => setBilling('monthly')}>Monthly</button>
        <button type="button" aria-pressed={billing === 'annual'} onClick={() => setBilling('annual')}>Annual</button>
      </div>
      {preview && <p className="microcopy">Preview pricing from the COREXGYM design.</p>}
    </div>
    <div className="grid three pricing-grid">
      {plans.map(plan => <article key={plan.slug} className={'panel price-card' + (plan.recommended ? ' recommended' : '')}>
        {plan.recommended && <p className="plan-badge">Recommended</p>}
        <h3>{plan.name}</h3><p>{plan.description}</p>
        <p className="price" key={billing}>{money(plan[billing])}<span> / month</span></p>
        <p className="microcopy">{billing === 'annual' ? money(plan.annual * 12) + ' billed for the full year' : 'One month of access'}</p>
        <ul className="check-list">{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
        <Link className={'button full ' + (plan.recommended ? 'primary' : 'secondary')}
          onClick={() => track('membership_plan_select', { plan: plan.slug, billing })}
          href={'/checkout?plan=' + plan.slug + '&billing=' + billing} data-cta="pricing">Choose {plan.name}<ArrowRight size={17} /></Link>
      </article>)}
    </div>
  </>;
}

export function Schedule({ slots, days, preview = false }: { slots: ClassSlot[]; days: string[]; preview?: boolean }) {
  const [day, setDay] = useState(days[0]);
  const [category, setCategory] = useState('All');
  const [trainer, setTrainer] = useState('All');
  const categories = ['All', ...new Set(slots.map(slot => slot.category))];
  const trainers = ['All', ...new Set(slots.map(slot => slot.trainer))];
  const dateIndex = days.indexOf(day);
  const matches = slots.filter(slot => slot.date === day && (category === 'All' || slot.category === category) && (trainer === 'All' || slot.trainer === trainer));
  return <>
    <div className="schedule-date">
      <button className="icon-button" type="button" disabled={dateIndex <= 0} aria-label="Previous day" onClick={() => setDay(days[dateIndex - 1])}><ChevronLeft /></button>
      <div className="day-tabs" aria-label="Select a class date">{days.map(value => <button type="button" key={value}
        aria-pressed={value === day} onClick={() => setDay(value)}>{dateLabel(value)}</button>)}</div>
      <button className="icon-button" type="button" disabled={dateIndex === days.length - 1} aria-label="Next day" onClick={() => setDay(days[dateIndex + 1])}><ChevronRight /></button>
    </div>
    <div className="filter-bar">
      <div className="filter-tabs" aria-label="Filter by class category">{categories.map(value => <button type="button" key={value}
        aria-pressed={value === category} onClick={() => setCategory(value)}>{value}</button>)}</div>
      {!preview && <label className="filter-select">Coach<select value={trainer} onChange={event => setTrainer(event.target.value)}>{trainers.map(value => <option key={value}>{value}</option>)}</select></label>}
    </div>
    <div className="schedule-list" aria-live="polite" key={day + category + trainer}>
      {matches.length === 0 && <p className="panel">No sessions match this day and filter.</p>}
      {matches.map(slot => <article className="class-row panel dark-panel" key={slot.id}>
        <time dateTime={slot.date + 'T' + slot.time}><Clock size={16} />{slot.time}</time>
        <div><h3>{slot.name}</h3><p>{slot.trainer} · {slot.duration} min · {slot.category}</p></div>
        <p className="class-status">{slot.demo ? 'Demo session' : slot.available ? slot.available + ' / ' + slot.capacity + ' spaces open' : 'Full'}</p>
        {slot.available > 0 && <Cta href={'/schedule?class=' + slot.id + '#class-booking'} kind="secondary" arrow={false} placement="schedule">Book Class</Cta>}
      </article>)}
    </div>
    {slots.some(slot => slot.demo) && <p className="microcopy">Demo sessions are for trying the booking flow. In-person class availability will appear after the gym publishes its schedule.</p>}
  </>;
}

function swipeDistance(event: TouchEvent, start: number) {
  return (event.changedTouches[0]?.clientX ?? start) - start;
}

export function Gallery({ small = false }: { small?: boolean }) {
  const [category, setCategory] = useState('All');
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef(0);
  const current = index === null ? undefined : facilities[index];
  const move = (delta: number) => setIndex(value => ((value ?? 0) + delta + facilities.length) % facilities.length);

  return <>
    {!small && <div className="filter-tabs" aria-label="Filter facility zones">{['All', ...facilities.map(item => item.category)].map(value =>
      <button type="button" key={value} aria-pressed={value === category} onClick={() => setCategory(value)}>{value}</button>)}</div>}
    <div className={'facility-grid ' + (small ? 'facility-preview' : '')}>
      {facilities.filter(item => category === 'All' || item.category === category).map(item =>
        <article className="facility-card dark-panel" key={item.image}>
          <button type="button" className="facility-image zoom" aria-label={'View ' + item.name + ' full screen'} onClick={() => {
            setIndex(facilities.indexOf(item)); dialog.current?.showModal();
          }}><Photo name={item.image} alt={item.name} /><Expand className="arrow-box" size={39} /></button>
          <div><h3>{item.name}</h3>{!small && <><p>{item.description}</p><small>{item.equipment}</small></>}</div>
        </article>)}
    </div>
    <dialog ref={dialog} aria-label="Facility image viewer" className="gallery-dialog dark-panel" onKeyDown={event => {
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'ArrowLeft') move(-1);
    }} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="gallery-inner" onTouchStart={event => { start.current = event.touches[0].clientX; }}
        onTouchEnd={event => { const distance = swipeDistance(event, start.current); if (Math.abs(distance) > 40) move(distance < 0 ? 1 : -1); }}>
        <button className="icon-button dialog-close" type="button" aria-label="Close gallery" onClick={() => dialog.current?.close()}><X /></button>
        <div className="gallery-image">{current && <Photo name={current.image} alt={current.name} sizes="95vw" />}</div>
        <div className="gallery-controls"><button className="icon-button" type="button" aria-label="Previous image" onClick={() => move(-1)}><ArrowLeft /></button>
          <p aria-live="polite">{current && index !== null && (current.name + ' · ' + (index + 1) + ' / ' + facilities.length)}</p>
          <button className="icon-button" type="button" aria-label="Next image" onClick={() => move(1)}><ArrowRight /></button>
        </div>
      </div>
    </dialog>
  </>;
}

const stories = [
  { category: 'Strength', name: 'A Consistent Strength Routine', detail: 'The Stitch example follows a three-day training routine with a focus on practicing the main lifts and showing up each week.', image: 'comparison' },
  { category: 'Fitness Habits', name: 'A Baseline for Progress', detail: 'A baseline photo can be one part of a training log. Strength, confidence and consistency offer other ways to see how training is going.', image: 'progress' },
];

export function Stories({ full = false, approvedQuote }: { full?: boolean; approvedQuote?: string }) {
  const [index, setIndex] = useState(0);
  const [position, setPosition] = useState(50);
  const start = useRef(0);
  const story = stories[index];
  function move(delta: number) {
    setPosition(50);
    setIndex(value => (value + delta + stories.length) % stories.length);
  }
  return <>
    {full && <div className="filter-tabs" aria-label="Filter stories">{stories.map((item, offset) =>
      <button type="button" key={item.name} aria-pressed={offset === index} onClick={() => { setIndex(offset); setPosition(50); }}>{item.category}</button>)}</div>}
    <div className="stories-grid" aria-roledescription="carousel" aria-label="Illustrative transformation stories"
      onTouchStart={event => { start.current = event.touches[0].clientX; }}
      onTouchEnd={event => {
        if ((event.target as HTMLElement).closest('input')) return;
        const distance = swipeDistance(event, start.current);
        if (Math.abs(distance) > 40) move(distance < 0 ? 1 : -1);
      }}>
      {index === 0 ? <div className="comparison" style={{ '--position': position + '%' } as React.CSSProperties}>
        <div className="compare-before" role="img" aria-label="Before photo from the Stitch example" />
        <div className="compare-after" role="img" aria-label="After photo from the Stitch example" />
        <div className="compare-handle" aria-hidden><ChevronLeft size={14} /><ChevronRight size={14} /></div>
        <span className="before-label">Before</span><span className="after-label">After</span>
        <input type="range" min="0" max="100" value={position} aria-label="Reveal before and after photos" onChange={event => setPosition(Number(event.target.value))} />
      </div> : <div className="story-image"><Photo name={story.image} alt="Illustrative training progress photo" /></div>}
      <div className="panel story-text" aria-live="polite" key={story.name}>
        <p className="eyebrow">Illustrative story</p><h3>{story.name}</h3><p>{story.detail}</p>
        <p className="microcopy">Reference imagery and stories are demonstration content pending approval.</p>
        {approvedQuote && <blockquote>{approvedQuote}</blockquote>}
        <div className="actions"><button className="icon-button" type="button" aria-label="Previous story" onClick={() => move(-1)}><ArrowLeft /></button>
          <span className="slide-counter">{index + 1} / {stories.length}</span>
          <button className="icon-button" type="button" aria-label="Next story" onClick={() => move(1)}><ArrowRight /></button></div>
        {!full && <Cta href="/transformations" kind="text">Explore Transformations</Cta>}
      </div>
    </div>
  </>;
}

export function DateBadge({ date, time }: { date: string; time: string }) {
  return <p className="date-badge"><CalendarDays size={18} />{dateLabel(date)} · {time}</p>;
}

