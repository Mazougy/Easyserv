import { ArrowUpRight, MapPin, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { uploadUrl } from '../services/api'
import { money } from '../utils/format'
import ProfileAvatar from './ProfileAvatar'

export function ServicePhoto({ path, alt = '', lazy = true }) {
  const [failed, setFailed] = useState(null)
  return path && failed !== path
    ? <img className="service-photo" src={uploadUrl(path)} alt={alt} loading={lazy ? 'lazy' : 'eager'} decoding="async" onError={() => setFailed(path)} />
    : <div className="service-placeholder"><Wrench size={30} aria-hidden="true" /><span>No photo</span></div>
}

export default function ServiceCard({ service }) {
  return (
    <article className="service-card panel">
      <Link className="service-card-image" to={`/services/${service.id}`} aria-label={`View ${service.title}`}>
        <ServicePhoto path={service.image_path} alt={service.title} />
      </Link>
      <div className="service-card-body">
        <div className="card-meta">
          <span className="badge">{service.category}</span>
          <strong className="price">{money(service.price)}</strong>
        </div>
        <h3><Link to={`/services/${service.id}`}>{service.title}</Link></h3>
        <p className="location"><MapPin size={16} aria-hidden="true" /> {service.city}</p>
        <div className="service-card-footer">
          <Link className="person" to={`/providers/${service.user_id}`}>
            <ProfileAvatar path={service.provider_image} size={34} />
            <span>{service.provider_name}</span>
          </Link>
          <Link className="icon-button" to={`/services/${service.id}`} aria-label={`Open ${service.title}`}>
            <ArrowUpRight size={20} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}
