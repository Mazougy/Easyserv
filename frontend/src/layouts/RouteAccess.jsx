import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { accountHome, useAuth } from '../context/AuthContext'
import { EmptyState, Loading } from '../components/Feedback'

export function RequireRole({ roles }) {
  const { user, checking } = useAuth()
  const { pathname, search } = useLocation()
  if (checking) return <div className="shell workspace"><Loading label="Checking your account…" /></div>
  if (!user) return <Navigate to="/login" state={{ next: pathname + search }} replace />
  if (!roles.includes(user.role)) {
    return (
      <div className="shell workspace">
        <EmptyState title="Access restricted" action={<Link to={accountHome(user)} className="button button--primary">Go to your account</Link>}>
          Your account does not have access to this page.
        </EmptyState>
      </div>
    )
  }
  return <Outlet />
}

export function GuestsOnly() {
  const { user, checking } = useAuth()
  if (checking) return <div className="shell workspace"><Loading label="Checking your account…" /></div>
  return user ? <Navigate to={accountHome(user)} replace /> : <Outlet />
}
