import { useState } from 'react'
import { ArrowLeft, CalendarDays, ClipboardList } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog'
import { EmptyState, Notice, ResourceState } from '../components/Feedback'
import { Field } from '../components/FormField'
import Pagination from '../components/Pagination'
import { useAuth } from '../context/AuthContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { useResource } from '../hooks/useResource'
import { PageHeading } from '../layouts/Workspace'
import { dateLabel, money, timestamp, titleCase } from '../utils/format'

export function BookingStatus({ status }) {
  return <span className={`status status--${status}`}>{titleCase(status)}</span>
}

function ReviewForm({ booking, onSaved, onCancel }) {
  const { request } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      await request(`/bookings/${booking.id}/review`, { method: 'POST', body })
      onSaved()
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="inset stack" onSubmit={submit}>
      <h3>Leave a review</h3>
      <Field label="Rating">
        <select name="rating" defaultValue="" required>
          <option value="" disabled>Choose a rating</option>
          {[[5, 'Excellent'], [4, 'Good'], [3, 'Average'], [2, 'Fair'], [1, 'Poor']].map(([value, label]) => (
            <option key={value} value={value}>{value} · {label}</option>
          ))}
        </select>
      </Field>
      <Field label="Comment"><textarea name="comment" rows={3} maxLength={2000} required /></Field>
      <Notice>{error}</Notice>
      <div className="actions">
        <button type="submit" className="button button--primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit review'}</button>
        <button type="button" className="button button--quiet" onClick={onCancel} disabled={busy}>Cancel review</button>
      </div>
    </form>
  )
}

function BookingCard({ booking, incoming, today, onChange, isDetail = false }) {
  const { request } = useAuth()
  const [confirmation, setConfirmation] = useState(null)
  const [inProgress, setInProgress] = useState(false)
  const [openReview, setOpenReview] = useState(false)
  const [reviewed, setReviewed] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const { status } = booking

  async function changeStatus(status) {
    setConfirmation(null)
    setError('')
    setSuccess('')
    setInProgress(true)
    try {
      await request(`/bookings/${booking.id}/status`, { method: 'PATCH', body: { status } })
      setSuccess(`Booking ${status}.`)
      onChange()
    } catch (failure) {
      setError(failure.message)
    } finally {
      setInProgress(false)
    }
  }

  const fields = [
    [incoming ? 'Client' : 'Provider', incoming ? booking.client_name : booking.provider_name],
    ['City', booking.city],
    ['Price', money(booking.price)],
    ['Booking date', dateLabel(booking.booking_date)],
    ['Requested at', timestamp(booking.created_at)],
  ]

  return (
    <article className={`booking-card stack ${isDetail ? 'panel page-panel' : 'inset'}`}>
      <div className="card-meta"><span className="badge">{booking.category}</span><BookingStatus status={status} /></div>
      <h2>{booking.service_title}</h2>
      <div className="data-grid">
        {fields.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
      </div>
      {booking.service_deleted_at && <p className="muted">This service was removed from the marketplace.</p>}
      <Notice>{error}</Notice>
      <Notice tone="success">{success}</Notice>
      <div className="actions booking-actions">
        {!isDetail && <Link className="button button--quiet button--small" to={`/bookings/${booking.id}`}>View booking details</Link>}
        {isDetail && !booking.service_deleted_at && !booking.provider_banned && (
          <Link className="button button--quiet button--small" to={`/services/${booking.service_id}`}>View service</Link>
        )}
        {incoming && status === 'pending' && (
          <>
            <button type="button" className="button button--primary button--small" disabled={inProgress} onClick={() => changeStatus('accepted')}>Accept</button>
            <button type="button" className="button button--danger-quiet button--small" disabled={inProgress} onClick={() => setConfirmation('rejected')}>Reject</button>
          </>
        )}
        {incoming && status === 'accepted' && booking.booking_date <= today && (
          <button type="button" className="button button--primary button--small" disabled={inProgress} onClick={() => setConfirmation('completed')}>Mark complete</button>
        )}
        {!incoming && status === 'completed' && !booking.review_id && !reviewed && !openReview && (
          <button type="button" className="button button--primary button--small" onClick={() => { setError(''); setSuccess(''); setOpenReview(true) }}>Leave a review</button>
        )}
      </div>
      {incoming && status === 'accepted' && booking.booking_date > today && <p className="muted">You can mark this booking complete on {dateLabel(booking.booking_date)}.</p>}
      {!incoming && status === 'completed' && (booking.review_id || reviewed) && <span className="badge fit">{booking.review_deleted_at ? 'Review removed' : 'Already reviewed'}</span>}
      {openReview && <ReviewForm booking={booking} onCancel={() => setOpenReview(false)} onSaved={() => {
        setOpenReview(false)
        setReviewed(true)
        setSuccess('Review submitted.')
        onChange()
      }} />}
      {confirmation && (
        <ConfirmDialog
          title={confirmation === 'rejected' ? 'Reject this booking?' : 'Mark this booking complete?'}
          action={confirmation === 'rejected' ? 'Reject booking' : 'Mark complete'}
          danger={confirmation === 'rejected'}
          onCancel={() => setConfirmation(null)}
          onConfirm={() => changeStatus(confirmation)}
        >
          {confirmation === 'rejected' ? 'The client will see this request as rejected.' : 'The client can leave a review after you mark the booking complete.'}
        </ConfirmDialog>
      )}
    </article>
  )
}

export function Bookings({ incoming = false }) {
  const title = incoming ? 'Provider bookings' : 'My bookings'
  usePageTitle(title)
  const [current, setCurrent] = useState({ incoming, page: 1 })
  const page = current.incoming === incoming ? current.page : 1
  const resource = useResource(`/bookings?view=${incoming ? 'received' : 'sent'}&page=${page}`, true)
  return (
    <>
      <PageHeading title={title}>{incoming ? 'Review requests clients send for your services.' : 'Track the status of your local service requests.'}</PageHeading>
      <section className="panel page-panel stack">
        <h2>{incoming ? 'Incoming booking requests' : 'Your booking history'}</h2>
        {!resource.data ? <ResourceState resource={resource} label="Loading bookings…" />
          : resource.data.items.length
            ? resource.data.items.map(booking => <BookingCard key={booking.id} booking={booking} today={resource.data.today} incoming={incoming} onChange={resource.reload} />)
            : (
              <EmptyState icon={ClipboardList} title={incoming ? 'No incoming bookings yet.' : 'You have no bookings yet.'} action={
                !incoming && <Link className="button button--primary" to="/services">Explore Services</Link>
              }>
                {incoming ? 'New requests will appear here when someone books one of your services.' : 'Find a service in the marketplace and send your first request.'}
              </EmptyState>
            )}
        {resource.data && <Pagination data={resource.data} onPage={page => setCurrent({ incoming, page })} />}
      </section>
    </>
  )
}

export function BookingDetail() {
  usePageTitle('Booking Details')
  const { id } = useParams()
  const { user } = useAuth()
  const resource = useResource(`/bookings/${id}`, true)
  const booking = resource.data
  const incoming = booking?.provider_id === user.id
  return (
    <>
      <PageHeading title="Booking details" action={
        <Link className="button button--quiet" to={incoming ? '/provider/bookings' : '/bookings'}><ArrowLeft size={17} aria-hidden="true" /> Back to bookings</Link>
      }>
        {booking && <span className="location"><CalendarDays size={17} aria-hidden="true" /> {dateLabel(booking.booking_date)}</span>}
      </PageHeading>
      {!booking ? <ResourceState resource={resource} label="Loading booking…" />
        : <BookingCard key={booking.id} booking={booking} today={booking.today} incoming={incoming} onChange={resource.reload} isDetail />}
    </>
  )
}
