import { useEffect, useState } from 'react'
import { CalendarCheck, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { dateLabel } from '../utils/format'
import { Notice } from './Feedback'

export default function BookingUpdates() {
  const { user, request } = useAuth()
  const { pathname } = useLocation()
  const [updates, setUpdates] = useState([])
  const [error, setError] = useState('')
  const accountId = user?.role !== 'admin' ? user?.id : null

  useEffect(() => {
    if (!accountId) return
    const controller = new AbortController()
    const fetchUpdates = () => {
      if (document.visibilityState !== 'visible') return
      request('/notifications', { signal: controller.signal })
        .then(setUpdates)
        .catch(() => {})
    }
    fetchUpdates()
    const interval = window.setInterval(fetchUpdates, 45_000)
    window.addEventListener('focus', fetchUpdates)
    return () => {
      controller.abort()
      window.clearInterval(interval)
      window.removeEventListener('focus', fetchUpdates)
    }
  }, [accountId, pathname, request])

  async function read(update) {
    setError('')
    try {
      await request(`/notifications/${update.id}`, { method: 'PUT', body: { status: update.status } })
      setUpdates(items => items.filter(item => item.id !== update.id || item.status !== update.status))
    } catch (failure) {
      setError(failure.message)
    }
  }

  if (!accountId || (!updates.length && !error)) return null
  return (
    <aside className="booking-updates" aria-label="Booking updates">
      <Notice>{error}</Notice>
      {updates.slice(0, 2).map(update => (
        <div className="booking-update" key={`${update.id}-${update.status}`}>
          <CalendarCheck size={19} aria-hidden="true" />
          <div>
            <Link to={`/bookings/${update.id}`} onClick={() => read(update)}>
              {update.view === 'received' ? 'New booking request' : 'Booking update'}
            </Link>
            <p>{update.view === 'received'
              ? `${update.client_name} requested ${update.service_title} for ${dateLabel(update.booking_date)}.`
              : `${update.provider_name} marked ${update.service_title} as ${update.status}.`}
            </p>
          </div>
          <button type="button" className="icon-button" aria-label="Dismiss booking update" onClick={() => read(update)}>
            <X size={17} aria-hidden="true" />
          </button>
        </div>
      ))}
    </aside>
  )
}
