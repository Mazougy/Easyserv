import { useState } from 'react'
import { Plus, Store } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog'
import { EmptyState, Notice, ResourceState } from '../components/Feedback'
import Pagination from '../components/Pagination'
import ServiceCard from '../components/ServiceCard'
import ServiceForm from '../components/ServiceForm'
import { useAuth } from '../context/AuthContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { useResource } from '../hooks/useResource'
import { PageHeading } from '../layouts/Workspace'
import { nameOf } from '../utils/format'

function ServiceList({ resource, onPage, columns = false, showAdd = false }) {
  const { request } = useAuth()
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  async function remove() {
    const service = selected
    setSelected(null)
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      await request(`/provider/services/${service.id}`, { method: 'DELETE' })
      setSuccess('Service removed from the marketplace.')
      if (resource.data.items.length === 1 && resource.data.page > 1) onPage(resource.data.page - 1)
      else resource.reload()
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      <Notice>{error}</Notice>
      <Notice tone="success">{success}</Notice>
      {!resource.data ? <ResourceState resource={resource} label="Loading your services…" />
        : resource.data.items.length
          ? (
            <>
              <div className={columns ? 'service-grid' : 'owned-list'}>
                {resource.data.items.map(service => (
                  <div className="owned-service" key={service.id}>
                    <ServiceCard service={service} />
                    <div className="actions">
                      <Link className="button button--quiet button--small" to={`/provider/services/${service.id}/edit`}>Edit service</Link>
                      <button className="button button--danger-quiet button--small" type="button" onClick={() => setSelected(service)} disabled={busy}>Remove service</button>
                    </div>
                  </div>
                ))}
              </div>
              <Pagination data={resource.data} onPage={onPage} />
            </>
          )
          : (
            <EmptyState icon={Store} title="No services published yet." action={showAdd && <Link to="/provider/services/new" className="button button--primary">Add a service</Link>}>
              Publish your first listing to make it available in the marketplace.
            </EmptyState>
          )}
      {selected && <ConfirmDialog title="Remove this service?" action="Remove service" onConfirm={remove} onCancel={() => setSelected(null)}>
        {selected.title} will be hidden from the marketplace. Existing bookings stay in the booking history.
      </ConfirmDialog>}
    </div>
  )
}

export function ProviderDashboard() {
  usePageTitle('Provider Dashboard')
  const { user } = useAuth()
  const { state } = useLocation()
  const [page, setPage] = useState(1)
  const [notice, setNotice] = useState(state?.notice || '')
  const services = useResource(`/provider/services?page=${page}&per_page=4`, true)

  function didSave() {
    setNotice('Service published.')
    if (page === 1) services.reload()
    else setPage(1)
  }

  return (
    <>
      <PageHeading title="Provider dashboard" action={<Link className="button button--quiet" to="/provider/services">My services</Link>}>
        Manage your listings and incoming requests.
      </PageHeading>
      <div className="provider-stats">
        <section className="panel page-panel stack">
          <p className="muted">Provider</p><h2>{nameOf(user)}</h2>
          {user.city && <p>{user.city}</p>}
          <Link to="/account" className="text-link fit">Edit provider profile</Link>
        </section>
        <section className="panel page-panel stack">
          <h2>Published services</h2>
          {services.data && <strong className="stat-value">{services.data.total}</strong>}
          <Link to="/provider/bookings" className="text-link fit">View provider bookings</Link>
        </section>
      </div>
      <Notice tone="success">{notice}</Notice>
      <div className="provider-workbench">
        <section className="panel page-panel stack">
          <h2>Your services</h2>
          <ServiceList resource={services} onPage={setPage} />
        </section>
        <section className="panel page-panel stack">
          <h2 className="prominent">Add a new service</h2>
          <ServiceForm onSaved={didSave} />
        </section>
      </div>
    </>
  )
}

export function MyServices() {
  usePageTitle('My Services')
  const [page, setPage] = useState(1)
  const { state } = useLocation()
  const resource = useResource(`/provider/services?page=${page}`, true)
  return (
    <>
      <PageHeading title="My services" action={<Link to="/provider/services/new" className="button button--primary"><Plus size={18} aria-hidden="true" /> Add service</Link>}>
        View, edit, or remove the services you’ve published.
      </PageHeading>
      <Notice tone="success">{state?.notice}</Notice>
      <ServiceList resource={resource} onPage={setPage} columns showAdd />
    </>
  )
}

export function EditService({ edit = false }) {
  usePageTitle(edit ? 'Edit Service' : 'Add Service')
  const { id } = useParams()
  const navigate = useNavigate()
  const service = useResource(edit ? `/provider/services/${id}` : null, true)

  function didSave() {
    navigate('/provider/services', { state: { notice: edit ? 'Service updated.' : 'Service published.' }, replace: true })
  }

  return (
    <>
      <PageHeading title={edit ? 'Edit service' : 'Add a new service'} action={<Link className="button button--quiet" to="/provider/services">Back to my services</Link>}>
        {edit ? 'Update the offer, photos, or booking availability.' : 'Add the details clients need to choose and book your service.'}
      </PageHeading>
      <section className="panel page-panel service-form-page">
        {edit && !service.data ? <ResourceState resource={service} label="Loading service…" />
          : <ServiceForm key={edit ? id : 'new'} initial={service.data} onSaved={didSave} />}
      </section>
    </>
  )
}
