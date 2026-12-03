import { ArrowLeft } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function Workspace({ children, admin = false }) {
  const { user } = useAuth()
  return (
    <div className="workspace shell">
      <div className="workspace-top">
        <Link className="button button--quiet button--small" to="/"><ArrowLeft size={16} aria-hidden="true" /> Return to home</Link>
        {admin
          ? <Link className="button button--quiet button--small" to="/services">Marketplace</Link>
          : (
            <nav aria-label="Account navigation" className="section-nav">
              <NavLink to="/account">My account</NavLink>
              <NavLink to="/bookings">My bookings</NavLink>
              {user?.role === 'provider' && <NavLink to="/provider/dashboard">Provider dashboard</NavLink>}
              {user?.role === 'provider' && <NavLink to="/provider/bookings">Provider bookings</NavLink>}
            </nav>
          )}
      </div>
      {children}
    </div>
  )
}

export function AccountWorkspace() {
  return <Workspace><Outlet /></Workspace>
}

export function PageHeading({ title, children, action }) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {action}
    </div>
  )
}
