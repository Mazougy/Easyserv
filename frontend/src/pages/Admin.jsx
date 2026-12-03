import { useState } from 'react'
import { ArrowLeft, CalendarDays, Search, Shield, Star, Store, Users } from 'lucide-react'
import { Link, NavLink, Outlet, useParams, useSearchParams } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog'
import { EmptyState, Notice, ResourceState } from '../components/Feedback'
import { Field } from '../components/FormField'
import Pagination from '../components/Pagination'
import ProfileAvatar from '../components/ProfileAvatar'
import { useAuth } from '../context/AuthContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { useResource } from '../hooks/useResource'
import { PageHeading, Workspace } from '../layouts/Workspace'
import { apiPath } from '../services/api'
import { dateLabel, money, nameOf, timestamp, titleCase } from '../utils/format'
import { BookingStatus } from './Bookings'

const sections = [
  { type: 'users', title: 'Users', icon: Users, text: 'Registered accounts in EasyServ.' },
  { type: 'services', title: 'Services', icon: Store, text: 'Offers created by providers.' },
  { type: 'bookings', title: 'Bookings', icon: CalendarDays, text: 'Booking requests sent by clients.' },
  { type: 'reviews', title: 'Reviews', icon: Star, text: 'Ratings and comments submitted.' },
]

const visibility = record => <span className={`status ${record.deleted_at || record.provider_banned ? 'status--rejected' : 'status--accepted'}`}>
  {record.deleted_at ? 'Removed' : record.provider_banned ? 'Provider banned' : 'Visible'}
</span>

const columns = {
  users: [
    ['Last name', record => record.name],
    ['First name', record => record.prenom],
    ['Email', record => record.email],
    ['Role', record => titleCase(record.role)],
    ['Created at', record => dateLabel(record.created_at)],
    ['Status', record => <span className={`status ${record.is_banned ? 'status--rejected' : 'status--accepted'}`}>{record.is_banned ? 'Banned' : 'Active'}</span>],
  ],
  services: [
    ['Title', record => record.title],
    ['Provider', record => record.provider_name],
    ['Category', record => record.category],
    ['City', record => record.city],
    ['Price', record => money(record.price)],
    ['Status', visibility],
  ],
  bookings: [
    ['Service', record => record.service_title],
    ['Client', record => record.client_name],
    ['Provider', record => record.provider_name],
    ['Booking date', record => dateLabel(record.booking_date)],
    ['Status', record => <BookingStatus status={record.status} />],
  ],
  reviews: [
    ['Service', record => record.service_title],
    ['Client', record => record.client_name],
    ['Provider', record => record.provider_name],
    ['Rating', record => `${record.rating}/5`],
    ['Comment', record => <span className="table-comment">{record.comment}</span>],
    ['Created at', record => dateLabel(record.created_at)],
    ['Status', visibility],
  ],
}

export function AdminLayout() {
  return (
    <Workspace admin>
      <nav className="admin-tabs" aria-label="Administration sections">
        <NavLink end to="/admin">Dashboard</NavLink>
        {sections.map(({ type, title }) => <NavLink key={type} to={`/admin/${type}`}>{title}</NavLink>)}
      </nav>
      <Outlet />
    </Workspace>
  )
}

export function AdminDashboard() {
  usePageTitle('Admin Dashboard')
  const totals = useResource('/admin/dashboard', true)
  return (
    <>
      <PageHeading title="Admin dashboard">Monitor activity and moderate the EasyServ marketplace.</PageHeading>
      {!totals.data ? <ResourceState resource={totals} label="Loading dashboard…" />
        : (
          <div className="admin-stats">
            {sections.map(({ type, title, icon: Icon, text }) => (
              <Link to={`/admin/${type}`} key={type} className="panel page-panel admin-stat">
                <div><span>{title}</span><Icon size={21} aria-hidden="true" /></div>
                <strong className="stat-value">{totals.data[type]}</strong>
                <p>{text}</p>
              </Link>
            ))}
          </div>
        )}
    </>
  )
}

function Moderation({ type, record, onSelected, disabled }) {
  if (type === 'users' && record.role !== 'admin') {
    return (
      <button type="button" className={`button button--small ${record.is_banned ? 'button--quiet' : 'button--danger-quiet'}`} onClick={() => onSelected(record)} disabled={disabled}>
        {record.is_banned ? 'Unban user' : 'Ban user'}
      </button>
    )
  }
  if ((type === 'services' || type === 'reviews') && !record.deleted_at) {
    return <button type="button" className="button button--danger-quiet button--small" onClick={() => onSelected(record)} disabled={disabled}>Remove {type === 'services' ? 'service' : 'review'}</button>
  }
  return null
}

function useModeration(type, reload) {
  const { request } = useAuth()
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const user = type === 'users'
  const service = type === 'services'
  const action = user ? (selected?.is_banned ? 'Unban user' : 'Ban user') : service ? 'Remove service' : 'Remove review'

  async function confirm() {
    const record = selected
    setSelected(null)
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const path = `/admin/${type}/${record.id}`
      if (user) {
        await request(`${path}/ban`, { method: 'PATCH', body: { is_banned: !record.is_banned } })
        setMessage(record.is_banned ? 'Account unbanned.' : 'Account banned.')
      } else {
        await request(path, { method: 'DELETE' })
        setMessage(service ? 'Service removed from the marketplace.' : 'Review removed from public ratings.')
      }
      reload()
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  const details = user
    ? (selected?.is_banned ? 'This account will be able to sign in again.' : 'This account will lose access to protected features and its listings will be hidden.')
    : service ? 'The offer will disappear from the marketplace and its booking history will be preserved.' : 'The review will disappear from public pages and provider ratings will be recalculated.'
  return {
    busy,
    select: setSelected,
    notices: <><Notice>{error}</Notice><Notice tone="success">{message}</Notice></>,
    dialog: selected && <ConfirmDialog title={`${action}?`} action={action} danger={!user || !selected.is_banned} onConfirm={confirm} onCancel={() => setSelected(null)}>{details}</ConfirmDialog>,
  }
}

export function AdminRecords({ type }) {
  const { title } = sections.find(section => section.type === type)
  usePageTitle(`Admin · ${title}`)
  const [parameters, setParameters] = useSearchParams()
  const search = parameters.get('search') || ''
  const page = parameters.get('page') || 1
  const canSearch = type === 'users' || type === 'services'
  const resource = useResource(apiPath(`/admin/${type}`, { search, page }), true)
  const moderation = useModeration(type, resource.reload)
  const headings = columns[type]

  function apply(event) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('search').trim()
    setParameters(value ? { search: value } : {})
  }

  return (
    <>
      <PageHeading title={`All ${type}`} />
      <section className="panel page-panel stack" aria-label={`All ${type}`}>
        {canSearch && (
          <form key={search} className="admin-search" onSubmit={apply}>
            <Field label={`Search ${type}`}><input type="search" name="search" defaultValue={search} maxLength={150} placeholder={type === 'users' ? 'Name or email' : 'Title, category, or provider'} /></Field>
            <button type="submit" className="button button--primary"><Search size={17} aria-hidden="true" /> Search</button>
            {search && <button type="button" className="button button--quiet" onClick={() => setParameters({})}>Clear</button>}
          </form>
        )}
        {moderation.notices}
        {!resource.data ? <ResourceState resource={resource} label={`Loading ${type}…`} />
          : (
            <>
              <p className="results-count" role="status">{resource.data.total} {resource.data.total === 1 ? title.toLowerCase().slice(0, -1) : type} found</p>
              {resource.data.items.length ? (
                <div className="table-scroll" tabIndex="0" role="region" aria-label={`${title} table`}>
                  <table>
                    <thead><tr><th scope="col">ID</th>{headings.map(([heading]) => <th scope="col" key={heading}>{heading}</th>)}<th scope="col">Actions</th></tr></thead>
                    <tbody>
                      {resource.data.items.map(record => (
                        <tr key={record.id}>
                          <td>{record.id}</td>
                          {headings.map(([heading, render]) => <td key={heading}>{render(record)}</td>)}
                          <td><div className="table-actions">
                            <Link to={`/admin/${type}/${record.id}`} className="button button--quiet button--small">View</Link>
                            <Moderation type={type} record={record} onSelected={moderation.select} disabled={moderation.busy} />
                          </div></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <EmptyState icon={Shield} title={search ? 'No records match this search.' : `No ${type} to display yet.`} />}
              <Pagination data={resource.data} onPage={page => setParameters(search ? { search, page } : { page })} />
            </>
          )}
      </section>
      {moderation.dialog}
    </>
  )
}

function recordFields(type, record) {
  if (type === 'users') return [
    ['Email', record.email], ['Phone', record.phone], ['City', record.city], ['Role', titleCase(record.role)],
    ['Status', record.is_banned ? 'Banned' : 'Active'], ['Created at', timestamp(record.created_at)], ['Bio', record.bio],
  ]
  if (type === 'services') return [
    ['Provider', <Link to={`/admin/users/${record.user_id}`}>{record.provider_name}</Link>],
    ['Category', record.category], ['City', record.city], ['Price', money(record.price)],
    ['Location 1', record.location_1], ['Location 2', record.location_2], ['Contact phone', record.contact_phone],
    ['WhatsApp', record.whatsapp_url], ['Facebook', record.facebook_url], ['Instagram', record.instagram_url],
    ['Created at', timestamp(record.created_at)], ['Status', visibility(record)], ['Description', record.description],
  ]
  if (type === 'bookings') return [
    ['Service', <Link to={`/admin/services/${record.service_id}`}>{record.service_title}</Link>],
    ['Client', <Link to={`/admin/users/${record.client_id}`}>{record.client_name}</Link>], ['Client email', record.client_email],
    ['Provider', <Link to={`/admin/users/${record.provider_id}`}>{record.provider_name}</Link>], ['Provider email', record.provider_email],
    ['Booking date', dateLabel(record.booking_date)], ['Requested at', timestamp(record.created_at)], ['Status', <BookingStatus status={record.status} />],
  ]
  return [
    ['Service', <Link to={`/admin/services/${record.service_id}`}>{record.service_title}</Link>],
    ['Booking', <Link to={`/admin/bookings/${record.booking_id}`}>Booking {record.booking_id}</Link>],
    ['Client', <Link to={`/admin/users/${record.client_id}`}>{record.client_name}</Link>],
    ['Provider', <Link to={`/admin/users/${record.provider_id}`}>{record.provider_name}</Link>],
    ['Rating', `${record.rating} / 5`], ['Status', visibility(record)],
    ['Created at', timestamp(record.created_at)], ['Comment', record.comment],
  ]
}

export function AdminDetail({ type }) {
  const { id } = useParams()
  const singular = type.slice(0, -1)
  const title = `${titleCase(singular)} details`
  usePageTitle(title)
  const resource = useResource(`/admin/${type}/${id}`, true)
  const moderation = useModeration(type, resource.reload)
  const record = resource.data
  return (
    <>
      <PageHeading title={title} action={<Link className="button button--quiet" to={`/admin/${type}`}><ArrowLeft size={17} aria-hidden="true" /> Back to {type}</Link>} />
      {!record ? <ResourceState resource={resource} label={`Loading ${singular}…`} />
        : (
          <section className="panel page-panel stack">
            <div className="section-heading">
              <div className="person">
                {type === 'users' && <ProfileAvatar path={record.profile_image} role={record.role} size={54} />}
                <h2>{type === 'users' ? nameOf(record) : type === 'services' ? record.title : `${titleCase(singular)} #${record.id}`}</h2>
              </div>
              <div className="actions">
                {type === 'services' && !record.deleted_at && !record.provider_banned && <Link className="button button--quiet button--small" to={`/services/${record.id}`}>View public listing</Link>}
                <Moderation type={type} record={record} onSelected={moderation.select} disabled={moderation.busy} />
              </div>
            </div>
            {moderation.notices}
            <dl className="admin-details">
              {recordFields(type, record).map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="preserve-lines">{value || '—'}</dd></div>)}
            </dl>
          </section>
        )}
      {moderation.dialog}
    </>
  )
}
