import { useState } from 'react'
import { Camera, Store } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Field } from '../components/FormField'
import { Notice, ResourceState } from '../components/Feedback'
import ProfileAvatar from '../components/ProfileAvatar'
import Rating from '../components/Rating'
import { useAuth } from '../context/AuthContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { useResource } from '../hooks/useResource'
import { PageHeading } from '../layouts/Workspace'
import { useFormValidation } from '../hooks/useFormValidation'
import { prepareImage } from '../utils/image'
import { dateLabel, nameOf, titleCase } from '../utils/format'
import { GOVERNORATES, identityRules } from '../utils/validation'

function AccountForms({ initial }) {
  const { request, updateUser } = useAuth()
  const { state } = useLocation()
  const [profile, setProfile] = useState(initial)
  const [busy, setBusy] = useState(null)
  const [feedback, setFeedback] = useState({ section: 'profile', success: state?.notice })
  const { errors, validate, checkField } = useFormValidation(identityRules)

  async function save(event, photo = false) {
    event.preventDefault()
    const form = event.currentTarget
    if (!photo && !validate(form)) return
    const fields = new FormData(form)
    const section = photo ? 'photo' : 'profile'
    setFeedback({ section })
    if (photo && !fields.get('photo')?.size) {
      setFeedback({ section, error: 'Choose a JPG, PNG, or WebP photo.' })
      return
    }

    setBusy(section)
    try {
      if (photo) {
        const shrunk = await prepareImage(fields.get('photo'))
        if (shrunk.size > 4 * 1024 * 1024) {
          setFeedback({ section, error: 'This photo is still too large. Choose a smaller one.' })
          return
        }
        fields.set('photo', shrunk, shrunk.name)
      }
      const data = await request(photo ? '/profile/photo' : '/profile', {
        method: photo ? 'POST' : 'PUT',
        body: photo ? fields : Object.fromEntries(fields),
      })
      setProfile(data)
      updateUser(data)
      if (photo) form.reset()
      setFeedback({ section, success: photo ? 'Profile photo updated.' : 'Profile updated.' })
    } catch (failure) {
      setFeedback({ section, error: failure.message })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="account-grid">
      <section className="panel page-panel account-summary stack">
        <div className="person profile-person">
          <ProfileAvatar path={profile.profile_image} role={profile.role} size={76} />
          <div><h2>{nameOf(profile)}</h2><span className="badge">{titleCase(profile.role)}</span></div>
        </div>
        <dl className="account-meta"><dt>Member since</dt><dd>{dateLabel(profile.created_at)}</dd></dl>
        {profile.reputation && <Rating summary={profile.reputation} />}
        <form className="stack" onSubmit={event => save(event, true)}>
          <Field label="Profile photo" hint="JPG, PNG, or WebP. Large photos are resized automatically."><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required /></Field>
          {feedback.section === 'photo' && <><Notice>{feedback.error}</Notice><Notice tone="success">{feedback.success}</Notice></>}
          <button className="button button--quiet fit" type="submit" disabled={Boolean(busy)}><Camera size={17} aria-hidden="true" /> {busy === 'photo' ? 'Uploading…' : 'Upload profile photo'}</button>
        </form>
        {profile.role === 'client'
          ? <Link className="button button--quiet fit" to="/become-provider"><Store size={17} aria-hidden="true" /> Become a provider</Link>
          : <Link className="text-link fit" to={`/providers/${profile.id}`}>View public provider profile</Link>}
      </section>

      <section className="panel page-panel stack">
        <h2>Edit profile</h2>
        <form className="stack" onSubmit={event => save(event)} onBlur={checkField} noValidate>
          <div className="form-grid">
            <Field label="First name" error={errors.prenom}><input name="prenom" autoComplete="given-name" maxLength={50} defaultValue={profile.prenom} /></Field>
            <Field label="Last name" error={errors.name}><input name="name" autoComplete="family-name" maxLength={50} defaultValue={profile.name} /></Field>
          </div>
          <Field label="Email" error={errors.email}><input type="email" name="email" autoComplete="email" maxLength={254} defaultValue={profile.email} /></Field>
          <div className="form-grid">
            <Field label="Phone" hint="Tunisian number, e.g. +216 22 123 456." error={errors.phone}><input type="tel" name="phone" inputMode="tel" autoComplete="tel" maxLength={30} defaultValue={profile.phone || ''} /></Field>
            <Field label="City" error={errors.city}>
              <select name="city" autoComplete="address-level1" defaultValue={GOVERNORATES.includes(profile.city) ? profile.city : ''}>
                <option value="" disabled>Select your governorate</option>
                {GOVERNORATES.map(governorate => <option key={governorate} value={governorate}>{governorate}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Bio"><textarea name="bio" maxLength={1200} rows={4} defaultValue={profile.bio || ''} /></Field>
          {feedback.section === 'profile' && <><Notice>{feedback.error}</Notice><Notice tone="success">{feedback.success}</Notice></>}
          <button className="button button--primary fit" type="submit" disabled={Boolean(busy)}>{busy === 'profile' ? 'Saving…' : 'Update profile'}</button>
        </form>
      </section>
    </div>
  )
}

export function Account() {
  usePageTitle('My Account')
  const resource = useResource('/profile', true)
  return (
    <>
      <PageHeading title="My account">Manage your account details and profile photo.</PageHeading>
      {resource.data ? <AccountForms key={resource.data.id} initial={resource.data} /> : <ResourceState resource={resource} label="Loading your account…" />}
    </>
  )
}

export function BecomeProvider() {
  usePageTitle('Become a Provider')
  const { user, request, updateUser } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    setError('')
    setBusy(true)
    try {
      const provider = await request('/profile/become-provider', { method: 'POST', body })
      updateUser(provider)
      navigate('/provider/dashboard', { state: { notice: 'Your provider profile is ready.' }, replace: true })
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  if (user.role === 'provider') return <Navigate to="/provider/dashboard" replace />
  return (
    <>
      <PageHeading title="Become a provider">Publish local services and manage incoming bookings with your EasyServ account.</PageHeading>
      <section className="panel page-panel narrow stack">
        <h2>Set up your provider profile</h2>
        <p className="muted">Tell clients what kind of work you do. You can still use this account to book services from other providers.</p>
        <form className="stack" onSubmit={submit}>
          <Field label="Provider bio" hint="Describe your skills or experience. Your bio appears on your public provider profile.">
            <textarea name="bio" rows={5} maxLength={1200} defaultValue={user.bio || ''} required />
          </Field>
          <Notice>{error}</Notice>
          <div className="actions">
            <button type="submit" className="button button--primary" disabled={busy}>{busy ? 'Setting up…' : 'Become a provider'}</button>
            <Link className="button button--quiet" to="/account">Back to my account</Link>
          </div>
        </form>
      </section>
    </>
  )
}
