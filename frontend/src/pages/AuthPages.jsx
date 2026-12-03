import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Field } from '../components/FormField'
import { Notice } from '../components/Feedback'
import { accountHome, useAuth } from '../context/AuthContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { api } from '../services/api'

export function Login() {
  usePageTitle('Login')
  const { state } = useLocation()
  const { signIn, reason } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const credentials = Object.fromEntries(new FormData(event.currentTarget))
    setError('')
    setBusy(true)
    try {
      const user = await signIn(credentials)
      const next = typeof state?.next === 'string' ? state.next : ''
      const clientPage = /^\/(?:account|become-provider|bookings|services)(?:[/?#]|$)/.test(next)
      const providerPage = user.role === 'provider' && /^\/provider\//.test(next)
      navigate(user.role !== 'admin' && (clientPage || providerPage) ? next : accountHome(user), { replace: true })
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="auth-heading"><h1>Welcome back</h1><p>Sign in to manage your profile and bookings.</p></div>
      <form className="stack auth-form" onSubmit={submit}>
        <Field label="Email"><input name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" defaultValue={state?.email || ''} required /></Field>
        <Field label="Password"><input name="password" type="password" autoComplete="current-password" maxLength={72} placeholder="Enter your password" required /></Field>
        <Notice tone="success">{state?.registered && 'Account created. Sign in to continue.'}</Notice>
        <Notice>{error || reason}</Notice>
        <button type="submit" className="button button--primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="auth-note">New to EasyServ? <Link to="/register">Create an account</Link></p>
    </>
  )
}

export function Register() {
  usePageTitle('Register')
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setError('')
    setBusy(true)
    try {
      await api('/auth/register', { method: 'POST', body: values })
      navigate('/login', { state: { registered: true, email: values.email }, replace: true })
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="auth-heading"><h1>Create your account</h1><p>Join EasyServ to request local services.</p></div>
      <form className="stack auth-form" onSubmit={submit}>
        <div className="form-grid">
          <Field label="First name"><input name="prenom" autoComplete="given-name" maxLength={50} required /></Field>
          <Field label="Last name"><input name="name" autoComplete="family-name" maxLength={50} required /></Field>
        </div>
        <Field label="Email"><input name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" required /></Field>
        <Field label="Password" hint="Use at least 8 characters."><input name="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" required /></Field>
        <div className="form-grid">
          <Field label="Phone (optional)"><input name="phone" type="tel" maxLength={30} autoComplete="tel" /></Field>
          <Field label="City (optional)"><input name="city" maxLength={100} autoComplete="address-level2" /></Field>
        </div>
        <Notice>{error}</Notice>
        <button className="button button--primary" type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Register'}</button>
      </form>
      <p className="auth-note">Already registered? <Link to="/login">Sign in</Link></p>
    </>
  )
}
