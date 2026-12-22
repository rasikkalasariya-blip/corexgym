import { Cta, PageHeading } from '@/components/ui';
export default function NotFound() {
  return <section className="section"><PageHeading tag="404" title="Page Not Found">The page you requested could not be found.</PageHeading>
    <div className="wrap"><Cta href="/">Back to COREXGYM</Cta></div>
  </section>;
}

