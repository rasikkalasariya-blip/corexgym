import Link from 'next/link';
import { BookOpen, Check, Compass, Dumbbell, MapPin, Phone, ShieldCheck, Target, Users } from 'lucide-react';
import FitnessCalculator from './calculator';
import { FilteredCards, Gallery, Pricing, Stories } from './interactive';
import { ArticleCard, ProgramListCard, TrainerCard } from './home';
import { Closing, Cta, Heading, JsonLd, PageHeading, Photo } from './ui';
import { ContactForm } from './forms';
import { businessSettings, catalog, coaches, demo, posts, pricing, siteUrl, testimonial } from '@/lib/server';
import { money } from '@/lib/content';

export function ProgramsPage() {
  const items = catalog();
  return <>
    <section className="program-hero">
      <div className="program-hero-media"><Photo name="barbell-floor" alt="COREXGYM strength training floor" sizes="100vw" eager /></div>
      <div className="wrap program-hero-inner"><p className="eyebrow">Training Programs</p>
        <h1>Training Programs Built For <span className="accent">Real Results.</span></h1>
        <p className="intro">Find a structured training program around your goals, your experience and the way you like to move.</p>
        <div className="actions"><Cta href="/free-trial">Claim Your Free Trial</Cta><Cta href="#programs-catalog" kind="secondary">Browse Programs</Cta></div>
      </div>
    </section>
    <section className="section light" id="programs-catalog"><div className="wrap">
      <FilteredCards label="Program categories" levels items={items.map(item => ({
        key: item.slug, category: item.category, level: item.level, content: <ProgramListCard program={item} />,
      }))} />
    </div></section>
    <section className="section alternate"><div className="wrap">
      <Heading tag="Choose Your Starting Point" title="Not Sure Which Program Fits?" />
      <div className="grid three">{[['New To Training?', 'strength-training'], ['Focused On Fat Loss?', 'weight-loss'], ['Chasing Strength?', 'muscle-building']].map(([title, slug]) =>
        <article className="panel benefit" key={slug}><Target /><h3>{title}</h3><Cta href={'/programs/' + slug} kind="text">Explore the Program</Cta></article>)}</div>
    </div></section>
    <Closing title="Try Any Program With A Free Pass." />
  </>;
}

export function AboutPage() {
  const pillars = [
    [Users, 'Zero Gym Intimidation', 'A clear orientation and approachable coaching help you feel comfortable from the first visit.'],
    [Target, 'Structured Progression', 'Build from the fundamentals with steps you can track and repeat.'],
    [ShieldCheck, 'Transparent Standards', 'Know what is included and how to get guidance when you need it.'],
  ] as const;
  return <>
    <section className="section"><div className="wrap split-grid editorial">
      <div><p className="eyebrow">The COREXGYM Philosophy</p><h1>Built For Consistency<span className="accent">, Not Intimidation.</span></h1>
        <p className="intro">A training environment for everyday athletes, built around clear coaching, purposeful equipment and repeatable progress.</p>
        <div className="actions"><Cta href="/free-trial">Claim Your Free Trial</Cta><Cta href="/facilities" kind="secondary">Tour The Gym</Cta></div>
      </div>
      <div className="editorial-image zoom"><Photo name="gym-interior" alt="Strength equipment on the COREXGYM floor" eager /></div>
    </div></section>
    <section className="section light"><div className="wrap"><Heading tag="Our Coaching Pillars" title="Three Pillars Behind Every Member Journey" />
      <div className="grid three">{pillars.map(([Icon, title, detail]) => <article className="panel benefit reveal" key={title}><Icon /><h3>{title}</h3><p>{detail}</p></article>)}</div>
    </div></section><Closing title="Experience COREXGYM In Person" />
  </>;
}

export function CoachesPage() {
  return <><PageHeading tag="Trainers & Coaches" title={<>Meet Your <span className="accent">COREXGYM</span> Coaches</>}>
    Explore coaching specializations and find a starting point for your training.</PageHeading>
    <section className="section light"><div className="wrap grid two dark-panel">{coaches().map(trainer => <TrainerCard key={trainer.slug} trainer={trainer} />)}</div></section>
    <Closing title="Find Your Coaching Fit." /></>;
}

export function FacilitiesPage() {
  return <><PageHeading tag="Facilities & Zones" title={<>Dedicated <span className="accent">Training Zones</span></>}>Purpose-built spaces for strength, endurance and functional training.</PageHeading>
    <section className="section light"><div className="wrap"><Gallery /></div></section>
    <Closing title="See The Training Floor In Person." /></>;
}

export function TransformationsPage() {
  const quote = testimonial();
  return <><PageHeading tag="Member Transformations" title={<>Real <span className="accent">Transformations</span></>}>Explore training journeys and the habits behind steady progress.</PageHeading>
    <section className="section light"><div className="wrap"><Stories full approvedQuote={quote.approved ? quote.quote : undefined} /></div></section>
    <Closing /></>;
}

export function BlogPage() {
  const items = posts();
  return <><PageHeading tag="Training Blog" title={<>Evidence-Based <span className="accent">Guides</span></>}>Practical reading on training, recovery and building a routine.</PageHeading>
    <section className="section light"><div className="wrap">
      <FilteredCards label="Article categories" items={[...items.slice(4), ...items.slice(0, 4)].map(article => ({
        key: article.slug, category: article.category, content: <ArticleCard article={article} />,
      }))} />
    </div></section></>;
}

export function CalculatorPage() {
  return <><PageHeading tag="Fitness Calculators" title={<>Daily Calorie &amp; <span className="accent">Macro Calculator</span></>}>Get a starting estimate for daily energy and macronutrients.</PageHeading>
    <section className="section light"><div className="wrap dark-panel"><FitnessCalculator /></div></section></>;
}

export function MembershipPage() {
  const plans = pricing();
  return <><PageHeading tag="Membership & Pricing" title={<>Invest In <span className="accent">Yourself.</span></>}>Compare access and coaching support across all three plans.</PageHeading>
    <section className="section compact"><div className="wrap"><Pricing plans={plans} preview={demo} /></div></section>
    <section className="section light"><div className="wrap"><Heading title="Compare Plan Benefits" />
      <table className="compare-table"><thead><tr><th scope="col">Plan benefits</th>{plans.map(plan => <th key={plan.slug} scope="col">{plan.name}</th>)}</tr></thead>
        <tbody>
          <tr><th scope="row">Monthly access</th>{plans.map(plan => <td key={plan.slug}>{money(plan.monthly)}</td>)}</tr>
          <tr><th scope="row">Annual payment</th>{plans.map(plan => <td key={plan.slug}>{money(plan.annual * 12)}</td>)}</tr>
          {['Open gym access', 'Group class access', 'One-on-one coaching'].map((value, row) => <tr key={value}><th scope="row">{value}</th>
            {plans.map((plan, col) => <td key={plan.slug}>{col >= row ? <Check size={16} aria-label="Included" /> : <span aria-label="Unavailable">–</span>}</td>)}</tr>)}
        </tbody>
      </table>
    </div></section><Closing /></>;
}

export function ContactPage() {
  const business = businessSettings();
  return <><PageHeading tag="Contact & Location" title={<>Get In <span className="accent">Touch</span></>}>Ask about training, your first visit or your membership.</PageHeading>
    <section className="section light"><div className="wrap flow-grid dark-panel">
      <ContactForm />
      <aside className="panel flow-panel"><h2><MapPin size={22} /> Visit COREXGYM</h2>
        <p>{business.address || 'Get in touch to confirm the location before your visit.'}</p>
        <h3>Opening Hours</h3><p>{business.hours || 'Contact the gym for current opening hours.'}</p>
        {business.phone && <p><a href={'tel:' + business.phone}><Phone size={17} />{business.phone}</a></p>}
        {business.email && <p><a href={'mailto:' + business.email}>{business.email}</a></p>}
        <div className="actions">
          {business.maps && <Cta href={business.maps} kind="secondary">Get Directions</Cta>}
          {business.whatsapp && <Cta href={'https://wa.me/' + business.whatsapp} kind="secondary">Chat on WhatsApp</Cta>}
        </div>
        {business.address && business.maps && <iframe className="map" title="COREXGYM location" loading="lazy"
          src={'https://maps.google.com/maps?output=embed&q=' + encodeURIComponent(business.address)} referrerPolicy="strict-origin-when-cross-origin" />}
      </aside>
    </div></section></>;
}

export function ProgramDetail({ item }: { item: ReturnType<typeof catalog>[number] }) {
  return <>
    <section className="section"><div className="wrap split-grid editorial">
      <div><Breadcrumb href="/programs" label="Training Programs" current={item.title} />
        <p className="eyebrow">{item.category} · {item.level}</p><h1>{item.title}</h1>
        <p className="intro">{item.description}</p><Cta href="/free-trial">Try This Program</Cta>
      </div>
      <div className="editorial-image"><Photo name={item.image} alt={item.name + ' training session'} eager /></div>
    </div></section>
    <section className="section light"><div className="wrap grid two">
      <article className="panel benefit"><Dumbbell /><h2>How You Will Train</h2><p>{item.benefit}</p></article>
      <article className="panel benefit"><Compass /><h2>Who It Is For</h2><p>{item.audience}</p></article>
    </div></section>
    <section className="section"><div className="wrap"><Heading title="Related Programs" /><div className="grid two">
      {catalog().filter(program => program.slug !== item.slug).slice(0, 2).map(program => <ProgramListCard key={program.slug} program={program} />)}
    </div></div></section>
  </>;
}

export function TrainerDetail({ item }: { item: ReturnType<typeof coaches>[number] }) {
  return <section className="section"><div className="wrap split-grid editorial trainer-detail">
    <div><Breadcrumb href="/trainers" label="Trainers & Coaches" current={item.name} />
      <p className="eyebrow">{item.role}</p><h1>{item.name}</h1><p className="intro">{item.description}</p>
      <p>Use your consultation to talk through your goals, training experience and schedule.</p>
      <Cta href="/free-trial?goal=Coach%20consultation">Request a Consultation</Cta>
    </div><div className="editorial-image"><Photo name={item.image} alt={item.name + ' coach portrait'} eager /></div>
  </div></section>;
}

export function ArticleDetail({ item }: { item: ReturnType<typeof posts>[number] }) {
  return <>
    <article className="section"><div className="wrap reading">
      <Breadcrumb href="/blog" label="Training Blog" current={item.title} />
      <p className="eyebrow"><BookOpen size={16} /> {item.category}</p><h1>{item.title}</h1><p className="intro">{item.description}</p>
      <div className="article-image"><Photo name={item.image} alt="" eager sizes="(max-width: 900px) 100vw, 850px" /></div>
      {item.sections.map(([title, copy]) => <section key={title}><h2>{title}</h2><p>{copy}</p></section>)}
      {item.slug === 'calculate-daily-calories' ? <Cta href="/calculators">Calculate Your Daily Calories</Cta> : <Cta href="/programs">Browse Training Programs</Cta>}
    </div></article>
    <section className="section light"><div className="wrap"><Heading title="Related Articles" />
      <div className="grid two">{posts().filter(article => article.slug !== item.slug).sort((a, b) => Number(b.category === item.category) - Number(a.category === item.category))
        .slice(0, 2).map(article => <ArticleCard key={article.slug} article={article} />)}</div>
    </div></section>
    <JsonLd value={{ '@context': 'https://schema.org', '@type': 'Article', headline: item.title, description: item.description,
      image: siteUrl + '/images/' + item.image + '.webp', author: { '@type': 'Organization', name: 'COREXGYM' },
      mainEntityOfPage: siteUrl + '/blog/' + item.slug }} />
  </>;
}

function Breadcrumb({ href, label, current }: { href: string; label: string; current: string }) {
  return <>
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden>/</span><Link href={href}>{label}</Link><span aria-hidden>/</span><span aria-current="page">{current}</span></nav>
    <JsonLd value={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl }, { '@type': 'ListItem', position: 2, name: label, item: siteUrl + href },
      { '@type': 'ListItem', position: 3, name: current },
    ] }} />
  </>;
}

export function LegalPage({ privacy }: { privacy: boolean }) {
  return <article className="section"><div className="wrap reading">
    <h1>{privacy ? 'Privacy Policy' : 'Terms & Conditions'}</h1>
    {privacy ? <>
      <h2>Information you provide</h2><p>We store contact details and reservation preferences to arrange visits, respond to inquiries and manage member access. Fitness calculators run in your browser.</p>
      <h2>Payments and optional analytics</h2><p>Payment details are entered directly on the hosted provider page when configured. Optional analytics starts after you opt in and can be disabled using the footer preference control when available.</p>
      <h2>Privacy requests</h2><p>Use the contact form for questions about access to or removal of account and reservation data.</p>
    </> : <>
      <h2>Trial and classes</h2><p>Bring your reservation reference to your visit. Contact the gym to change a trial booking or use the cancellation link to release a class spot.</p>
      <h2>Membership periods</h2><p>Checkout displays the price, access period and billing method before payment. Demo checkout and trial entries are for preview purposes.</p>
      <h2>Training and equipment</h2><p>Follow the gym’s operating rules, ask a coach if equipment is unfamiliar and respect other members’ training space.</p>
    </>}
    <Cta href="/contact" kind="text">Contact COREXGYM</Cta>
  </div></article>;
}

