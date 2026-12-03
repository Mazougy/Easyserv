import { useState } from 'react'
import { ArrowLeft, MapPin, Store } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { EmptyState, ResourceState } from '../components/Feedback'
import Pagination from '../components/Pagination'
import ProfileAvatar from '../components/ProfileAvatar'
import Rating from '../components/Rating'
import ServiceCard from '../components/ServiceCard'
import { usePageTitle } from '../hooks/usePageTitle'
import { useResource } from '../hooks/useResource'
import { apiPath } from '../services/api'
import { dateLabel, nameOf } from '../utils/format'

export default function ProviderProfile() {
  const { id } = useParams()
  const [pagination, setPagination] = useState({ id, page: 1 })
  const page = pagination.id === id ? pagination.page : 1
  const profile = useResource(`/providers/${id}`)
  const services = useResource(profile.data ? apiPath('/services', { provider_id: id, page }) : null)
  const provider = profile.data
  usePageTitle(provider ? nameOf(provider) : 'Provider profile')

  return (
    <div className="shell marketplace stack roomy">
      <Link className="back-link fit" to="/services"><ArrowLeft size={17} aria-hidden="true" /> Back to listings</Link>
      {!provider
        ? <ResourceState resource={profile} label="Loading provider…" />
        : (
          <>
            <header className="provider-profile panel">
              <div className="person profile-person">
                <ProfileAvatar path={provider.profile_image} size={92} />
                <div>
                  <h1>{nameOf(provider)}</h1>
                  {provider.city && <p className="location"><MapPin size={16} aria-hidden="true" /> {provider.city}</p>}
                  <Rating summary={provider.reputation} />
                </div>
              </div>
              {provider.bio && <p className="preserve-lines">{provider.bio}</p>}
              <small className="muted">Joined {dateLabel(provider.created_at)}</small>
            </header>
            <section className="stack" aria-labelledby="provider-services">
              <h2 id="provider-services">Published services</h2>
              {!services.data ? <ResourceState resource={services} label="Loading services…" />
                : services.data.items.length
                  ? <>
                      <div className="service-grid">{services.data.items.map(service => <ServiceCard key={service.id} service={service} />)}</div>
                      <Pagination data={services.data} onPage={page => setPagination({ id, page })} />
                    </>
                  : <EmptyState icon={Store} title="This provider has no published services." />}
            </section>
          </>
        )}
    </div>
  )
}
