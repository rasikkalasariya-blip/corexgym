import Link from 'next/link';
import { ArrowRight, Clock, MapPin } from 'lucide-react';
import { Brand } from './ui';
import { programs } from '@/lib/content';
import { Analytics } from './analytics';
import type { Business } from '@/lib/server';

export default function Footer({ business }: { business: Business }) {
  return <footer className="footer">
    <div className="wrap">
      <div className="footer-grid">
        <div>
          <Brand /><p>Build your strongest self with purposeful training and a community that keeps showing up.</p>
          <Link href="/free-trial" className="footer-cta" data-cta="footer">Claim your free trial <ArrowRight size={16} /></Link>
          <div className="social-links">
            {business.instagram && <a href={business.instagram}>Instagram</a>}
            {business.facebook && <a href={business.facebook}>Facebook</a>}
          </div>
        </div>
        <div><h2>Quick Links</h2>
          {[['About Us', 'about'], ['Membership', 'membership'], ['Class Schedule', 'schedule'], ['Trainers', 'trainers'], ['Facilities', 'facilities'], ['Transformations', 'transformations'], ['Training Blog', 'blog']].map(([label, href]) => <Link key={href} href={'/' + href}>{label}</Link>)}
        </div>
        <div><h2>Programs</h2>{programs.map(program => <Link key={program.slug} href={'/programs/' + program.slug}>{program.name}</Link>)}</div>
        <div><h2>Opening Hours</h2><p className="footer-detail"><Clock size={17} />{business.hours || 'Ask the team for current hours.'}</p>
          <h2>Visit &amp; Contact</h2><p className="footer-detail"><MapPin size={17} />{business.address || 'Contact us to plan your visit.'}</p>
          {business.phone && <a href={'tel:' + business.phone}>{business.phone}</a>}
          {business.email && <a href={'mailto:' + business.email}>{business.email}</a>}
          <Link href="/contact">Contact the gym</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} COREXGYM</span>
        <div><Link href="/privacy-policy">Privacy Policy</Link><Link href="/terms">Terms &amp; Conditions</Link><Analytics /></div>
      </div>
    </div>
  </footer>;
}

