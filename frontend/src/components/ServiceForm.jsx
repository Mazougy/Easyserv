import { useId, useRef, useState } from 'react'
import { CalendarClock, Plus, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useResource } from '../hooks/useResource'
import { days, timeLabel } from '../utils/format'
import { prepareImage } from '../utils/image'
import { Notice } from './Feedback'
import { Field } from './FormField'
import { ServicePhoto } from './ServiceCard'

function AvailabilityEditor({ ranges, onChange }) {
  const [day, setDay] = useState(days[0])
  const [start, setStart] = useState('09:00')
  const [end, setEnd] = useState('17:00')
  const [error, setError] = useState('')

  function add() {
    if (!start || !end || start >= end) {
      setError('Choose an end time after the start time.')
      return
    }
    if (ranges.some(range => range.day_name === day && start < range.end_time && end > range.start_time)) {
      setError('That time overlaps another range on the same day.')
      return
    }
    if (ranges.length >= 28) {
      setError('A service can have up to 28 availability ranges.')
      return
    }
    setError('')
    const next = [...ranges, { day_name: day, start_time: start, end_time: end }]
    next.sort((first, second) => days.indexOf(first.day_name) - days.indexOf(second.day_name) || first.start_time.localeCompare(second.start_time))
    onChange(next)
  }

  return (
    <fieldset className="inset stack availability-editor">
      <legend><CalendarClock size={19} aria-hidden="true" /> Available days and times</legend>
      <p>Clients can request bookings on these weekdays.</p>
      <div className="schedule-fields">
        <Field label="Day"><select value={day} onChange={event => setDay(event.target.value)}>{days.map(value => <option key={value}>{value}</option>)}</select></Field>
        <Field label="Start time"><input type="time" value={start} onChange={event => setStart(event.target.value)} /></Field>
        <Field label="End time"><input type="time" value={end} onChange={event => setEnd(event.target.value)} /></Field>
      </div>
      <button type="button" className="button button--quiet button--small fit" onClick={add}><Plus size={17} aria-hidden="true" /> Add availability</button>
      <Notice>{error}</Notice>
      {ranges.length
        ? (
          <ul className="availability-list">
            {ranges.map((range, index) => (
              <li key={`${range.day_name}-${range.start_time}`}>
                <span>{range.day_name}</span>
                <span>{range.start_time}–{range.end_time}</span>
                <button className="icon-button" type="button" aria-label={`Remove ${range.day_name} ${range.start_time}`} onClick={() => onChange(ranges.filter((_, position) => position !== index))}>
                  <X size={17} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )
        : <p className="muted">No availability added. The service can be listed, and booking opens once you add a day.</p>}
    </fieldset>
  )
}

export default function ServiceForm({ initial, onSaved }) {
  const { request } = useAuth()
  const catalog = useResource('/catalog')
  const categoryId = useId()
  const cityId = useId()
  const [schedule, setSchedule] = useState(() => (initial?.availability || []).map(range => ({
    day_name: range.day_name,
    start_time: timeLabel(range.start_time),
    end_time: timeLabel(range.end_time),
  })))
  const [remove, setRemove] = useState([])
  const [files, setFiles] = useState([])
  const [priceOnRequest, setPriceOnRequest] = useState(Boolean(initial && initial.price == null))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const images = initial?.images || []
  const maxPhotos = 6
  const suggestions = [...new Set([...(catalog.data?.city_suggestions || []), ...(catalog.data?.cities || [])])]

  async function submit(event) {
    event.preventDefault()
    if (lock.current) return
    setError('')
    if (images.length - remove.length + files.length > maxPhotos) {
      setError('A service can have up to six photos.')
      return
    }
    const form = event.currentTarget
    const inputs = Object.fromEntries(new FormData(form))

    setBusy(true)
    lock.current = true
    try {
      const photos = await Promise.all(files.map(prepareImage))
      if (photos.some(file => file.size > 4 * 1024 * 1024 || file.size === 0)) {
        setError('Choose photos between 1 byte and 4 MB.')
        return
      }
      const body = new FormData()
      body.append('payload', JSON.stringify({ ...inputs, price: priceOnRequest ? null : inputs.price, availability: schedule, remove_image_ids: remove }))
      for (const file of photos) body.append('images[]', file, file.name)
      const service = await request(initial ? `/provider/services/${initial.id}` : '/provider/services', { method: initial ? 'PUT' : 'POST', body })
      if (!initial) {
        form.reset()
        setFiles([])
        setSchedule([])
        setPriceOnRequest(false)
      }
      onSaved(service)
    } catch (failure) {
      setError(failure.message)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return (
    <form className="stack service-form" onSubmit={submit}>
      <Field label="Service title"><input name="title" defaultValue={initial?.title} maxLength={150} required /></Field>
      <Field label="Description"><textarea name="description" defaultValue={initial?.description} maxLength={5000} rows={5} required /></Field>
      <div className="form-grid">
        <Field label="Category"><input name="category" list={categoryId} defaultValue={initial?.category} placeholder="Choose or type a category" maxLength={80} required /></Field>
        <div className="price-field">
          <Field label="Price (TND)"><input type="number" name="price" min="0" max="99999999.99" step="0.01" defaultValue={initial?.price ?? ''} placeholder="e.g. 40.00" disabled={priceOnRequest} /></Field>
          <label className="check-label"><input type="checkbox" checked={priceOnRequest} onChange={event => setPriceOnRequest(event.target.checked)} /> Price on request</label>
        </div>
        <Field label="City"><input name="city" list={cityId} defaultValue={initial?.city} placeholder="Choose or type a city" maxLength={100} required /></Field>
        <Field label="Service photos" hint={files.length ? `${files.length} new ${files.length === 1 ? 'photo' : 'photos'} selected.` : 'JPG, PNG, or WebP. Up to 6 photos. Large photos are resized automatically.'}>
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={event => setFiles(Array.from(event.target.files))} />
        </Field>
        <Field label="Location 1"><input name="location_1" defaultValue={initial?.location_1 || ''} placeholder="Street or landmark" maxLength={200} /></Field>
        <Field label="Location 2"><input name="location_2" defaultValue={initial?.location_2 || ''} placeholder="Additional area (optional)" maxLength={200} /></Field>
        <Field label="Contact phone"><input name="contact_phone" type="tel" defaultValue={initial?.contact_phone || ''} maxLength={30} /></Field>
        <Field label="WhatsApp link"><input name="whatsapp_url" type="url" defaultValue={initial?.whatsapp_url || ''} placeholder="https://wa.me/…" maxLength={400} /></Field>
        <Field label="Facebook link"><input name="facebook_url" type="url" defaultValue={initial?.facebook_url || ''} placeholder="https://www.facebook.com/…" maxLength={400} /></Field>
        <Field label="Instagram link"><input name="instagram_url" type="url" defaultValue={initial?.instagram_url || ''} placeholder="https://www.instagram.com/…" maxLength={400} /></Field>
      </div>
      <datalist id={categoryId}>{catalog.data?.categories.map(category => <option key={category} value={category} />)}</datalist>
      <datalist id={cityId}>{suggestions.map(city => <option key={city} value={city} />)}</datalist>
      {images.length > 0 && (
        <fieldset className="inset stack">
          <legend>Current photos</legend>
          <div className="edit-photos">
            {images.map((image, index) => (
              <div key={image.id} className={remove.includes(image.id) ? 'queued-removal' : ''}>
                <div className="edit-photo"><ServicePhoto path={image.image_path} alt={`Current service photo ${index + 1}`} /></div>
                <button type="button" className="button button--quiet button--small" onClick={() => setRemove(current => current.includes(image.id) ? current.filter(id => id !== image.id) : [...current, image.id])}>
                  {remove.includes(image.id) ? 'Keep photo' : 'Remove photo'} {index + 1}
                </button>
              </div>
            ))}
          </div>
        </fieldset>
      )}
      <AvailabilityEditor ranges={schedule} onChange={setSchedule} />
      <Notice>{error}</Notice>
      <button className="button button--primary" type="submit" disabled={busy}>{busy ? 'Saving…' : initial ? 'Save changes' : 'Publish service'}</button>
    </form>
  )
}
