import provider from '../assets/provider.webp'
import client from '../assets/client.webp'
import admin from '../assets/admin.webp'
import { uploadUrl } from '../services/api'

const portraits = { client, provider, admin }

export default function ProfileAvatar({ path, role = 'provider', size = 40 }) {
  const fallback = portraits[role] || client
  return (
    <img
      className="avatar"
      src={uploadUrl(path) || fallback}
      width={size}
      height={size}
      alt=""
      decoding="async"
      onError={event => { if (event.currentTarget.src !== new URL(fallback, window.location.href).href) event.currentTarget.src = fallback }}
    />
  )
}
