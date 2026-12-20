import {
  ArrowRight, ArrowUpRight, CalendarCheck, CarFront, GraduationCap, LayoutDashboard,
  ListChecks, Search, ShieldCheck, Sparkles, SprayCan, Star, UserRoundCheck, Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { accountHome, useAuth } from '../context/AuthContext'
import { EmptyState, ResourceState } from '../components/Feedback'
import ServiceCard from '../components/ServiceCard'
import { useResource } from '../hooks/useResource'
import { usePageTitle } from '../hooks/usePageTitle'
import illustration from '../assets/local-providers.webp'
import clientPortrait from '../assets/client.webp'
import providerPortrait from '../assets/provider.webp'
import RotatingText from '../components/RotatingText'
import Typewriter from '../components/Typewriter'

const benefits = [
  { Icon: UserRoundCheck, title: 'Provider profiles' },
  { Icon: CalendarCheck, title: 'Simple booking' },
  { Icon: Star, title: 'Client reviews' },
]

const heroMessages = [
  'Find trusted local providers, explore the services they offer, and manage your bookings in one place.',
  'Plumbers, tutors, cleaners and more: request help near you in a few clicks.',
  'Compare prices, availability and client reviews before you decide.',
  'Offer your own skills and receive booking requests from people nearby.',
]

const steps = [
  { Icon: Search, title: 'Find', description: 'Search by category, city or price.' },
  { Icon: UserRoundCheck, title: 'Choose', description: 'Compare providers, prices and reviews.' },
  { Icon: CalendarCheck, title: 'Book', description: 'Pick a day and follow your request.' },
]

const categories = [
  { Icon: Wrench, title: 'Home Repair' },
  { Icon: GraduationCap, title: 'Education' },
  { Icon: SprayCan, title: 'Cleaning' },
  { Icon: CarFront, title: 'Transportation' },
  { Icon: Sparkles, title: 'Beauty' },
  { Icon: Wrench, title: 'Mechanical Repair' },
]

const reasons = [
  { Icon: Search, title: 'Easy service discovery', description: 'Narrow the catalog to the work, people, and places you need.' },
  { Icon: UserRoundCheck, title: 'Simple provider onboarding', description: 'Use the same account to find local help and offer your own services.' },
  { Icon: ListChecks, title: 'Clear service information', description: 'See prices, locations, photos, and availability before you book.' },
  { Icon: LayoutDashboard, title: 'Booking management', description: 'Keep your requests and their current status together.' },
  { Icon: ShieldCheck, title: 'Reviews from clients', description: 'Read feedback tied to completed bookings.' },
]

export default function Home() {
  usePageTitle()
  const { user } = useAuth()
  const featured = useResource('/services?per_page=3')

  return (
    <div className="shell home">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title" aria-label="Local Services Made Easy"><Typewriter first="Local Services" second="Made Easy" /></h1>
          <RotatingText items={heroMessages} className="hero-lead" />
          <div className="hero-actions actions">
            <Link to={user ? accountHome(user) : '/register'} className="button button--primary">
              {user ? 'Go to your account' : 'Get Started'} <ArrowRight size={20} aria-hidden="true" />
            </Link>
            <Link to="/services" className="button button--quiet">Explore Services</Link>
          </div>
          <ul className="hero-benefits" aria-label="Platform features">
            {benefits.map(({ Icon, title }) => (
              <li key={title}><span className="feature-icon"><Icon size={20} aria-hidden="true" /></span><span>{title}</span></li>
            ))}
          </ul>
        </div>
        <div className="hero-art">
          <img src={illustration} width="614" height="451" alt="Illustration of six local professionals standing together" fetchPriority="high" />
        </div>
      </section>

      <section className="home-section" id="how-it-works" aria-labelledby="how-title">
        <div className="section-heading"><h2 id="how-title">How it works</h2><p className="section-lead">Three simple steps, no paperwork.</p></div>
        <ol className="steps-grid steps-track">
          {steps.map(({ Icon, title, description }, position) => (
            <li className="step-card panel" key={title}>
              <span className="step-number" aria-hidden="true">{position + 1}</span>
              <span className="feature-icon"><Icon size={22} aria-hidden="true" /></span>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
        <div className="steps-cta">
          <Link to="/services" className="button button--primary">Start exploring <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      </section>

      <section className="home-section" aria-labelledby="categories-title">
        <div className="section-heading">
          <h2 id="categories-title">Service categories</h2>
          <Link className="text-link" to="/services">All categories <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <div className="category-grid">
          {categories.map(({ Icon, title }) => (
            <Link className="category-tile panel" to={`/services?category=${encodeURIComponent(title)}`} key={title}>
              <Icon size={25} aria-hidden="true" />
              <span>{title}</span>
              <ArrowUpRight className="tile-arrow" size={17} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section" aria-labelledby="featured-title">
        <div className="section-heading">
          <h2 id="featured-title">Featured services</h2>
          <Link to="/services" className="text-link">Browse all services <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        {!featured.data
          ? <ResourceState resource={featured} label="Loading services…" />
          : featured.data.items.length
            ? <div className="service-grid">{featured.data.items.map(service => <ServiceCard key={service.id} service={service} />)}</div>
            : <EmptyState icon={Search} title="No services published yet.">New listings will appear here when providers publish them.</EmptyState>}
      </section>

      <section className="home-section why-section panel" id="why-easyserv" aria-labelledby="why-title">
        <div className="why-intro">
          <h2 id="why-title">Why EasyServ?</h2>
          <p>Local help, with the details you need to choose and book confidently.</p>
          <div className="why-roles">
            <div className="why-role"><img src={clientPortrait} width="46" height="46" alt="" /><span><strong>Clients</strong>Find help and book a day.</span></div>
            <div className="why-role"><img src={providerPortrait} width="46" height="46" alt="" /><span><strong>Providers</strong>Publish services and get requests.</span></div>
          </div>
          <div className="actions">
            <Link to={user ? accountHome(user) : '/register'} className="button button--primary">{user ? 'Go to your account' : 'Create an account'}</Link>
            <Link to="/services" className="button button--quiet">Browse services</Link>
          </div>
        </div>
        <div className="why-list">
          {reasons.map(({ Icon, title, description }) => (
            <div className="why-item" key={title}><Icon size={21} aria-hidden="true" /><div><h3>{title}</h3><p>{description}</p></div></div>
          ))}
        </div>
      </section>
    </div>
  )
}
