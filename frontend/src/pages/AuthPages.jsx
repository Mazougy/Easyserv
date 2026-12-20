import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Field } from '../components/FormField'
import { Notice } from '../components/Feedback'
import { accountHome, useAuth } from '../context/AuthContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { useFormValidation } from '../hooks/useFormValidation'
import { api } from '../services/api'
import {
  GOVERNORATES, identityRules, validateConfirm, validateEmail, validatePassword,
} from '../utils/validation'

const loginRules = {
  email: validateEmail,
  password: value => (value ? '' : 'Password is required.'),
}
const registerRules = {
  ...identityRules,
  password: validatePassword,
  confirm: (value, values) => validateConfirm(values.password, value),
}

export function Login() {
  usePageTitle('Login')
  const { state } = useLocation()
  const { signIn, reason } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { errors, validate, checkField } = useFormValidation(loginRules)

  async function submit(event) {
    event.preventDefault()
    const credentials = validate(event.currentTarget)
    if (!credentials) return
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
      <form className="stack auth-form" onSubmit={submit} onBlur={checkField} noValidate>
        <Field label="Email" error={errors.email}><input name="email" type="email" autoComplete="email" maxLength={254} placeholder="name@gmail.com" defaultValue={state?.email || ''} /></Field>
        <Field label="Password" error={errors.password}><input name="password" type="password" autoComplete="current-password" maxLength={72} placeholder="Enter your password" /></Field>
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
  const { errors, validate, checkField } = useFormValidation(registerRules)

  async function submit(event) {
    event.preventDefault()
    const form = validate(event.currentTarget)
    if (!form) return
    const { confirm: _confirm, ...values } = form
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
      <form className="stack auth-form" onSubmit={submit} onBlur={checkField} noValidate>
        <div className="form-grid">
          <Field label="First name" error={errors.prenom}><input name="prenom" autoComplete="given-name" maxLength={50} /></Field>
          <Field label="Last name" error={errors.name}><input name="name" autoComplete="family-name" maxLength={50} /></Field>
        </div>
        <Field label="Email" error={errors.email}><input name="email" type="email" autoComplete="email" maxLength={254} placeholder="name@gmail.com" /></Field>
        <div className="form-grid">
          <Field label="Phone" hint="Tunisian number, e.g. +216 22 123 456." error={errors.phone}><input name="phone" type="tel" inputMode="tel" maxLength={30} autoComplete="tel" placeholder="+216 22 123 456" /></Field>
          <Field label="City" error={errors.city}>
            <select name="city" autoComplete="address-level1" defaultValue="">
              <option value="" disabled>Select your governorate</option>
              {GOVERNORATES.map(governorate => <option key={governorate} value={governorate}>{governorate}</option>)}
            </select>
          </Field>
        </div>
        <div className="form-grid">
          <Field label="Password" hint="Use at least 8 characters." error={errors.password}><input name="password" type="password" maxLength={72} autoComplete="new-password" /></Field>
          <Field label="Confirm password" error={errors.confirm}><input name="confirm" type="password" maxLength={72} autoComplete="new-password" /></Field>
        </div>
        <Notice>{error}</Notice>
        <button className="button button--primary" type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Register'}</button>
      </form>
      <p className="auth-note">Already registered? <Link to="/login">Sign in</Link></p>
    </>
  )
}
