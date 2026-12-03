import { AlertCircle, CheckCircle2, LoaderCircle } from 'lucide-react'

export function Notice({ children, tone = 'error' }) {
  if (!children) return null
  const Icon = tone === 'success' ? CheckCircle2 : AlertCircle
  return (
    <div className={`notice notice--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon aria-hidden="true" size={19} /> <span>{children}</span>
    </div>
  )
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="loading" role="status">
      <LoaderCircle size={19} aria-hidden="true" /> {label}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="empty">
      {Icon && <Icon aria-hidden="true" size={28} />}
      <strong>{title}</strong>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

export function ResourceState({ resource, label }) {
  if (resource.error) {
    return (
      <div className="stack">
        <Notice>{resource.error.message}</Notice>
        {resource.error.status !== 404 && <button type="button" className="button button--quiet fit" onClick={resource.reload}>Try again</button>}
      </div>
    )
  }
  return <Loading label={label} />
}
