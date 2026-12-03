import { useState } from 'react'
import { ArrowLeft, CalendarDays, ExternalLink, MapPin, Phone, Star } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Field } from '../components/FormField'
import { EmptyState, Loading, Notice, ResourceState } from '../components/Feedback'
import Pagination from '../components/Pagination'
import ProfileAvatar from '../components/ProfileAvatar'
import Rating from '../components/Rating'
import { ServicePhoto } from '../components/ServiceCard'
import { useAuth } from '../context/AuthContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { useResource } from '../hooks/useResource'
import { dateLabel, money, timeLabel, weekday } from '../utils/format'

function Gallery({ service }) {
  const [selected, setSelected] = useState(0)
  const paths = service.images.length ? service.images.map(image => image.image_path) : [service.image_path]

  return (
    <div className="gallery panel">
      <div className="gallery-main"><ServicePhoto path={paths[selected]} alt={`${service.title}, photo ${selected + 1}`} lazy={false} /></div>
      {paths.length > 1 && (
        <div className="gallery-thumbs" aria-label="Service photos">
          {paths.map((path, index) => (
            <button type="button" key={path} aria-label={`Show photo ${index + 1}`} aria-pressed={selected === index} onClick={() => setSelected(index)}>
              <ServicePhoto path={path} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function BookingForm({ service }) {
  const { user, request, checking } = useAuth()
  const { pathname } = useLocation()
  const [date, setDate] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [busy, setBusy] = useState(false)

  async function book(event) {
    event.preventDefault()
    setError('')
    setSuccess(false)
    if (!date || !service.availability.some(range => range.day_name === weekday(date))) {
      setError('Choose a date on one of the available weekdays listed above.')
      return
    }
    setBusy(true)
    try {
      await request('/bookings', { method: 'POST', body: { service_id: service.id, booking_date: date } })
      setSuccess(true)
      setDate('')
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="inset booking-form stack" aria-labelledby="booking-title">
      <h2 id="booking-title"><CalendarDays size={20} aria-hidden="true" /> Request a booking</h2>
      {checking ? <Loading label="Checking your account…" />
        : user?.role === 'admin' ? <p>Booking requests are available to client and provider accounts.</p>
          : user?.id === service.user_id ? <p>This is your own service. <Link to={`/provider/services/${service.id}/edit`}>Edit service</Link></p>
            : !service.availability.length ? <p>Bookings will open when the provider adds availability.</p>
              : !user ? <Link className="button button--primary fit" to="/login" state={{ next: pathname }}>Sign in to book</Link>
                : (
                  <form className="stack" onSubmit={book}>
                    <p>Choose a date that matches the availability above.</p>
                    <Field label="Booking date"><input type="date" required min={service.today} value={date} onChange={event => setDate(event.target.value)} /></Field>
                    <Notice>{error}</Notice>
                    <Notice tone="success">{success && <>Booking request sent. <Link to="/bookings">View my bookings</Link></>}</Notice>
                    <button className="button button--primary" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Book this service'}</button>
                  </form>
                )}
    </section>
  )
}

function ClientReviews({ service }) {
  const [page, setPage] = useState(1)
  const reviews = useResource(`/services/${service.id}/reviews?page=${page}`)
  return (
    <section className="inset stack" aria-labelledby="reviews-title">
      <div className="section-heading">
        <h2 id="reviews-title">Client reviews</h2>
        <Rating summary={service.service_rating} />
      </div>
      {!reviews.data ? <ResourceState resource={reviews} label="Loading reviews…" />
        : reviews.data.items.length
          ? <>
              {reviews.data.items.map(review => (
                <article className="review" key={review.id}>
                  <div className="section-heading">
                    <strong>{review.reviewer}</strong>
                    <span className="rating"><Star size={16} aria-hidden="true" /> {review.rating} / 5</span>
                  </div>
                  <p className="preserve-lines">{review.comment}</p>
                  <small className="muted">{dateLabel(review.created_at)}</small>
                </article>
              ))}
              <Pagination data={reviews.data} onPage={setPage} />
            </>
          : <EmptyState title="No reviews for this service yet." />}
    </section>
  )
}

function ServiceInfo({ service }) {
  const links = [['WhatsApp', service.whatsapp_url], ['Facebook', service.facebook_url], ['Instagram', service.instagram_url]]
    .filter(([, url]) => url && /^https?:\/\//i.test(url))
  return (
    <div className="panel service-overview stack">
      <div className="card-meta"><span className="badge">{service.category}</span><strong className="price">{money(service.price)}</strong></div>
      <h1>{service.title}</h1>
      <p className="preserve-lines">{service.description}</p>
      <div className="data-grid">
        <div><span>City</span><strong className="location"><MapPin size={15} aria-hidden="true" /> {service.city}</strong></div>
        {service.location_1 && <div><span>Location 1</span><strong>{service.location_1}</strong></div>}
        {service.location_2 && <div><span>Location 2</span><strong>{service.location_2}</strong></div>}
      </div>
      {(service.contact_phone || links.length > 0) && (
        <section className="inset stack">
          <h2>Contact</h2>
          {service.contact_phone && <a className="text-link fit" href={`tel:${service.contact_phone.replace(/[^+\d]/g, '')}`}><Phone size={16} aria-hidden="true" /> {service.contact_phone}</a>}
          {links.length > 0 && (
            <div className="actions">
              {links.map(([label, url]) => <a key={label} className="button button--quiet button--small" href={url} target="_blank" rel="noreferrer">{label} <ExternalLink size={15} aria-hidden="true" /></a>)}
            </div>
          )}
        </section>
      )}
      <section className="inset stack" aria-labelledby="availability-title">
        <h2 id="availability-title">Available days and times</h2>
        {service.availability.length
          ? (
            <ul className="availability-list">
              {service.availability.map(range => <li key={range.id}><span>{range.day_name}</span><span>{timeLabel(range.start_time)}–{timeLabel(range.end_time)}</span></li>)}
            </ul>
          )
          : <p>No availability has been set.</p>}
      </section>
      <BookingForm service={service} />
      <ClientReviews service={service} />
    </div>
  )
}

export default function ServiceDetails() {
  const { id } = useParams()
  const resource = useResource(`/services/${id}`)
  const service = resource.data
  usePageTitle(service?.title || 'Service details')

  return (
    <div className="shell marketplace stack roomy">
      <Link className="back-link fit" to="/services"><ArrowLeft size={17} aria-hidden="true" /> Back to listings</Link>
      {!service
        ? <ResourceState resource={resource} label="Loading service…" />
        : (
          <div className="service-detail-grid" key={id}>
            <div className="stack">
              <Gallery service={service} />
              <section className="panel provider-summary stack">
                <h2>About the provider</h2>
                <div className="person">
                  <ProfileAvatar path={service.provider_image} size={56} />
                  <div>
                    <Link className="text-link" to={`/providers/${service.user_id}`}>{service.provider_name}</Link>
                    {service.provider_city && <p className="muted">{service.provider_city}</p>}
                  </div>
                </div>
                <Rating summary={service.reputation} />
                {service.provider_bio && <p className="preserve-lines">{service.provider_bio}</p>}
              </section>
            </div>
            <ServiceInfo service={service} />
          </div>
        )}
    </div>
  )
}
