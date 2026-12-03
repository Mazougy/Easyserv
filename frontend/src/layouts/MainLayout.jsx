import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import Brand from '../components/Brand'
import ThemeToggle from '../components/ThemeToggle'
import BookingUpdates from '../components/BookingUpdates'
import { useAuth } from '../context/AuthContext'
import { Notice } from '../components/Feedback'

function Navigation() {
  const { user, signOut, checking } = useAuth()
  const { pathname, hash } = useLocation()
  const [openFor, setOpenFor] = useState(null)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const current = pathname + hash
  const expanded = openFor === current

  async function logout() {
    setSigningOut(true)
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (failure) {
      setError(failure.message)
    } finally {
      setSigningOut(false)
      setOpenFor(null)
    }
  }

  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Brand />
        <button
          type="button" aria-label={expanded ? 'Close menu' : 'Open menu'}
          aria-expanded={expanded} aria-controls="site-navigation" className="icon-button menu-toggle"
          onClick={() => setOpenFor(expanded ? null : current)}
        >
          {expanded ? <X size={23} /> : <Menu size={23} />}
        </button>
        <nav id="site-navigation" className={`site-nav${expanded ? ' is-open' : ''}`} aria-label="Main navigation">
          <div className="nav-main">
            <NavLink to="/" end onClick={() => setOpenFor(null)}>Home</NavLink>
            <NavLink to="/services" onClick={() => setOpenFor(null)}>Explore Services</NavLink>
            <Link to="/#how-it-works" onClick={() => setOpenFor(null)}>How It Works</Link>
          </div>
          <div className="nav-account">
            {user && (
              <>
                <NavLink to={user.role === 'admin' ? '/admin' : '/account'} onClick={() => setOpenFor(null)}>
                  {user.role === 'admin' ? 'Administration' : 'My Account'}
                </NavLink>
                <button className="button button--quiet button--small" type="button" onClick={logout} disabled={signingOut}>Log out</button>
              </>
            )}
            {!checking && !user && (
              <>
                <Link to="/login" onClick={() => setOpenFor(null)}>Login</Link>
                <Link to="/register" className="button button--primary button--small" onClick={() => setOpenFor(null)}>Register</Link>
              </>
            )}
            <ThemeToggle />
          </div>
        </nav>
      </div>
      {error && <div className="shell"><Notice>{error}</Notice></div>}
    </header>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <Brand />
        <nav aria-label="Footer">
          <Link to="/services">Explore Services</Link>
          <Link to="/#how-it-works">How It Works</Link>
        </nav>
        <small>© {new Date().getFullYear()} EasyServ</small>
      </div>
    </footer>
  )
}

export default function MainLayout() {
  const { pathname } = useLocation()
  const publicPage = pathname === '/' || pathname.startsWith('/services') || pathname.startsWith('/providers')
  return (
    <div className="site-frame">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navigation />
      <BookingUpdates />
      <main id="main-content" className="site-main"><Outlet /></main>
      {publicPage && <Footer />}
    </div>
  )
}
