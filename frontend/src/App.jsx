import { useLayoutEffect } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { EmptyState } from './components/Feedback'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { usePageTitle } from './hooks/usePageTitle'
import AuthLayout from './layouts/AuthLayout'
import MainLayout from './layouts/MainLayout'
import { GuestsOnly, RequireRole } from './layouts/RouteAccess'
import { AccountWorkspace } from './layouts/Workspace'
import { Account, BecomeProvider } from './pages/Account'
import { AdminDashboard, AdminDetail, AdminLayout, AdminRecords } from './pages/Admin'
import { Login, Register } from './pages/AuthPages'
import { BookingDetail, Bookings } from './pages/Bookings'
import Explore from './pages/Explore'
import Home from './pages/Home'
import ProviderProfile from './pages/ProviderProfile'
import { EditService, MyServices, ProviderDashboard } from './pages/ProviderWorkspace'
import ServiceDetails from './pages/ServiceDetails'

function ScrollToPage() {
  const { pathname, hash } = useLocation()

  useLayoutEffect(() => {
    const id = hash.slice(1)
    const target = id ? document.getElementById(id) : null
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  return null
}

function NotFound() {
  usePageTitle('Page Not Found')
  return (
    <div className="shell workspace">
      <EmptyState title="Page not found" action={<Link to="/" className="button button--primary">Return to home</Link>}>
        This EasyServ page is unavailable.
      </EmptyState>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <ThemeProvider>
        <AuthProvider>
          <ScrollToPage />
          <Routes>
            <Route element={<GuestsOnly />}>
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
              </Route>
            </Route>
            <Route element={<MainLayout />}>
              <Route index element={<Home />} />
              <Route path="/services" element={<Explore />} />
              <Route path="/services/:id" element={<ServiceDetails />} />
              <Route path="/providers/:id" element={<ProviderProfile />} />
              <Route element={<RequireRole roles={['client', 'provider']} />}>
                <Route element={<AccountWorkspace />}>
                  <Route path="/account" element={<Account />} />
                  <Route path="/become-provider" element={<BecomeProvider />} />
                  <Route path="/bookings" element={<Bookings />} />
                  <Route path="/bookings/:id" element={<BookingDetail />} />
                  <Route element={<RequireRole roles={['provider']} />}>
                    <Route path="/provider/dashboard" element={<ProviderDashboard />} />
                    <Route path="/provider/services" element={<MyServices />} />
                    <Route path="/provider/services/new" element={<EditService />} />
                    <Route path="/provider/services/:id/edit" element={<EditService edit />} />
                    <Route path="/provider/bookings" element={<Bookings incoming />} />
                  </Route>
                </Route>
              </Route>
              <Route element={<RequireRole roles={['admin']} />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboard />} />
                  {['users', 'services', 'bookings', 'reviews'].flatMap(type => [
                    <Route key={type} path={type} element={<AdminRecords key={type} type={type} />} />,
                    <Route key={`${type}-details`} path={`${type}/:id`} element={<AdminDetail key={type} type={type} />} />,
                  ])}
                </Route>
              </Route>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
