import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowDown, BadgeCheck, CalendarCheck, Clock, Dumbbell, HeartHandshake, ListChecks, Plus, ShieldCheck, SlidersHorizontal, Sparkles, Users } from 'lucide-react';
import { HomeCalculator, HomeGallery, HomePricing, HomeSchedule, HomeStories } from './home-widgets';
import HeroPointer from './hero-pointer';
import { Closing, Cta, Heading, HeroPhoto, JsonLd, Photo, PhotoCard } from './ui';
import { catalog, classes, coaches, demo, posts, pricing, scheduleDays, testimonial } from '@/lib/server';
import { faqs } from '@/lib/content';

const trust = [
  [ShieldCheck, 'Expert Coaching'], [Dumbbell, 'Premium Equipment'],
  [SlidersHorizontal, 'Personalized Training'], [CalendarCheck, 'Flexible Memberships'], [Users, 'Supportive Community'],
] as const;

const intro = [
  [BadgeCheck, 'Professional Coaching', 'Learn how to train with clear guidance and purposeful feedback.'],
  [Dumbbell, 'Modern Equipment', 'Dedicated spaces for strength, cardio, conditioning and mobility.'],
  [ListChecks, 'Personalized Plans', 'Build a plan around your starting point, schedule and goals.'],
  [Users, 'Motivating Community', 'Train alongside people focused on getting better together.'],
] as const;

const benefits = [
  [ShieldCheck, 'Expert Personal Trainers', 'Find guidance for your first session, next lift or long-term goal.'],
  [Dumbbell, 'World-Class Gym Equipment', 'Train with purposeful equipment in dedicated zones.'],
  [ListChecks, 'Personalized Workout Programs', 'Work from a plan you can keep building on.'],
  [Clock, 'Flexible Training Hours', 'Find a regular time to train that fits your week.'],
  [HeartHandshake, 'Nutrition Guidance', 'Build practical habits that support your training.'],
  [Sparkles, 'Clean & Comfortable Facilities', 'Room to move, focus and get the work done.'],
] as const;

export function ProgramListCard({ program }: { program: ReturnType<typeof catalog>[number] }) {
  return <article className="catalog-card zoom">
    <Link className="catalog-image" href={'/programs/' + program.slug} tabIndex={-1} aria-hidden><Photo name={program.image} alt="" /></Link>
    <div className="card-body"><p className="eyebrow">{program.category} · {program.level}</p>
      <h3>{program.title}</h3><p>{program.description}</p><Cta href={'/programs/' + program.slug} kind="text">View Program</Cta>
    </div>
  </article>;
}

export function TrainerCard({ trainer }: { trainer: ReturnType<typeof coaches>[number] }) {
  return <article className="catalog-card trainer-card zoom">
    <Link className="catalog-image" href={'/trainers/' + trainer.slug} prefetch={false} tabIndex={-1} aria-hidden><Photo name={trainer.image} alt="" /></Link>
    <div className="card-body"><p className="eyebrow">{trainer.role}</p><h3>{trainer.name}</h3><p>{trainer.description}</p>
      <Cta href={'/trainers/' + trainer.slug} kind="text">View Profile</Cta></div>
  </article>;
}

export function ArticleCard({ article }: { article: ReturnType<typeof posts>[number] }) {
  return <article className="catalog-card zoom">
    <Link className="catalog-image" href={'/blog/' + article.slug} prefetch={false} tabIndex={-1} aria-hidden><Photo name={article.image} alt="" /></Link>
    <div className="card-body"><p className="eyebrow">{article.category}</p><h3>{article.title}</h3>
      <p>{article.description}</p><Cta href={'/blog/' + article.slug} kind="text">Read Article</Cta>
    </div>
  </article>;
}

function HomeSection({ id, className, children }: {
  id: string; className?: string; children: ReactNode;
}) {
  return <section id={id} className={className ? 'section ' + className : 'section'}>{children}</section>;
}

export default function Home() {
  const days = scheduleDays();
  const quote = testimonial();

  return <>
    <section id="hero" className="hero">
      <div className="hero-media"><HeroPhoto alt="Athlete training with battle ropes in a dark gym" /></div>
      <HeroPointer />
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <p className="eyebrow"><span className="desktop-copy">Your Body. Your Rules. Your Transformation.</span><span className="mobile-copy">Your Body. Your Rules.</span></p>
          <h1>Build Your <span className="accent">Strongest</span> Self.</h1>
          <p className="intro">
            <span className="desktop-copy">Expert coaching, world-class equipment and personalized fitness programs designed to help you become stronger, healthier and more confident.</span>
            <span className="mobile-copy">Expert coaching, world-class equipment and personalized fitness programs designed for real progress.</span>
          </p>
          <div className="actions">
            <Cta href="/free-trial" placement="hero" arrow={false}>Claim Your Free Trial</Cta>
            <Cta href="/about" kind="secondary" placement="hero" arrow={false} play>Explore The Gym</Cta>
          </div>
          <div className="hero-proof">
            <div className="avatar-stack" aria-hidden>
              <span><Photo name="marcus" alt="" sizes="40px" /></span>
              <span><Photo name="sofia" alt="" sizes="40px" /></span>
              <span><Photo name="progress" alt="" sizes="40px" /></span>
            </div>
            <div><strong><BadgeCheck size={16} className="accent" /> Beginner-Friendly Coaching</strong><p>Zero-pressure trial pass</p></div>
          </div>
        </div>
        <Link href="#trust-strip" className="scroll-link"><ArrowDown size={17} /> Scroll to explore</Link>
      </div>
    </section>
    <section className="trust-strip" id="trust-strip" aria-label="Training benefits"><div className="wrap trust-grid">
      {trust.map(([Icon, title]) => <div key={title}><Icon size={22} aria-hidden />{title}</div>)}
    </div></section>
    <HomeSection id="goals" className="light">
      <div className="wrap">
        <div className="section-split">
          <Heading tag="Choose Your Goal" title="Every Goal. Every Level. Every Body." />
          <p className="intro">Whatever your starting point, we have a training program built around your goals.</p>
        </div>
        <div className="program-bento">{catalog().map(item => <PhotoCard key={item.slug} {...item} href={'/programs/' + item.slug} />)}</div>
        <div className="section-action"><Cta href="/programs" kind="secondary">Explore All Programs</Cta></div>
      </div>
    </HomeSection>
    <HomeSection id="about" className="alternate">
      <div className="wrap split-grid editorial">
        <div className="editorial-image zoom reveal"><Photo name="gym-interior" alt="COREXGYM training floor and squat racks" /></div>
        <div>
          <Heading tag="About COREXGYM" title={<>More Than A Gym. <span className="accent">A Stronger Way To Live.</span></>}>
            Professional coaching, modern equipment and a supportive community built to keep you moving forward.
          </Heading>
          <div className="grid two feature-grid">{intro.map(([Icon, title, detail]) =>
            <div className="feature reveal" key={title}><Icon size={21} /><h3>{title}</h3><p>{detail}</p></div>)}</div>
          <Cta href="/about" kind="secondary">Get to Know COREXGYM</Cta>
        </div>
      </div>
    </HomeSection>
    <HomeSection id="calculator">
      <div className="wrap">
        <Heading tag="Fitness Tools" title="Know Your Body. Train Smarter.">Estimate your daily energy needs and see how an example macro split fits your goal.</Heading>
        <HomeCalculator />
      </div>
    </HomeSection>
    <HomeSection className="light" id="benefits">
      <div className="wrap">
        <Heading tag="Why COREXGYM" title="Built Different. Designed For Results." />
        <div className="grid three benefit-grid">{benefits.map(([Icon, title, detail]) => <article className="panel benefit reveal" key={title}><Icon size={26} /><h3>{title}</h3><p>{detail}</p></article>)}</div>
      </div>
    </HomeSection>
    <HomeSection className="alternate" id="transformations">
      <div className="wrap">
        <Heading tag="Training Journeys" title="Real People. Real Progress." />
        <HomeStories />
      </div>
    </HomeSection>
    <HomeSection id="schedule">
      <div className="wrap">
        <div className="section-split"><Heading tag="Class Schedule" title="Find Your Next Workout." />
          <Cta href="/schedule" kind="secondary">View Full Schedule</Cta></div>
        <HomeSchedule slots={classes(days)} days={days} />
      </div>
    </HomeSection>
    <HomeSection className="light" id="trainers">
      <div className="wrap">
        <div className="section-split"><Heading tag="Meet The Coaches" title="The Experts Behind Your Progress." />
          <Cta href="/trainers" kind="secondary">Meet All Coaches</Cta></div>
        <div className="grid two">{coaches().map(trainer => <TrainerCard key={trainer.slug} trainer={trainer} />)}</div>
      </div>
    </HomeSection>
    <HomeSection className="alternate" id="pricing">
      <div className="wrap"><Heading tag="Memberships" title="Invest In Yourself.">Choose the access and coaching support that fits how you train.</Heading>
        <HomePricing plans={pricing()} preview={demo} />
        <div className="section-action"><Cta href="/membership" kind="secondary">Compare Plan Benefits</Cta></div>
      </div>
    </HomeSection>
    <HomeSection id="facilities">
      <div className="wrap">
        <div className="section-split"><Heading tag="Facilities & Zones" title="Your New Training Ground." />
          <Cta href="/facilities" kind="secondary">Explore The Facilities</Cta></div>
        <HomeGallery />
      </div>
    </HomeSection>
    <HomeSection className="light" id="community">
      <div className="wrap split-grid editorial">
        <div>
          <Heading tag="The COREXGYM Community" title="Stronger Together.">
            A shared training floor, practical support and a place to build your own routine from day one.
          </Heading>
          {quote.approved && quote.quote && <blockquote>{quote.quote}</blockquote>}
          <Cta href="/free-trial" placement="community">Train With Us</Cta>
        </div>
        <div className="editorial-image zoom reveal"><Photo name="personal-training" alt="Coach working with an athlete on the gym floor" /></div>
      </div>
    </HomeSection>
    <HomeSection className="alternate" id="blog">
      <div className="wrap">
        <div className="section-split"><Heading tag="Training Blog" title="Train Smarter. Live Better." /><Cta href="/blog" kind="secondary">View All Articles</Cta></div>
        <div className="grid four">{posts().slice(0, 4).map(article => <ArticleCard key={article.slug} article={article} />)}</div>
      </div>
    </HomeSection>
    <HomeSection className="light" id="faq">
      <div className="wrap"><Heading tag="Frequently Asked Questions" title="Everything You Need To Know." />
        <div className="faq-list">{faqs.map(([question, answer]) => <details key={question} name="corex-faq">
          <summary>{question}<Plus size={19} aria-hidden /></summary><p>{answer}</p>
        </details>)}</div>
        <JsonLd value={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([name, text]) => ({
          '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text },
        })) }} />
      </div>
    </HomeSection>
    <Closing />
  </>;
}

