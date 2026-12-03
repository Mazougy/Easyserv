import { ArrowLeft } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import Brand from '../components/Brand'
import ThemeToggle from '../components/ThemeToggle'

export default function AuthLayout() {
  return (
    <main className="auth-frame">
      <div className="auth-toolbar">
        <Link className="button button--quiet button--small" to="/"><ArrowLeft size={16} aria-hidden="true" /> Return to home</Link>
        <ThemeToggle />
      </div>
      <div className="auth-content">
        <Brand descriptor="Local services marketplace" />
        <Outlet />
      </div>
    </main>
  )
}
