import assert from 'node:assert/strict'
import { createHmac, randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const origin = process.env.EASYSERV_TEST_API
const browserOrigin = process.env.EASYSERV_TEST_FRONTEND || 'http://127.0.0.1:5173'
const adminEmail = process.env.EASYSERV_TEST_ADMIN_EMAIL
const adminPassword = process.env.EASYSERV_TEST_ADMIN_PASSWORD
const secret = process.env.EASYSERV_TEST_JWT_SECRET
if (!origin || !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) || !adminEmail || !adminPassword || !secret) {
  throw new Error('Set the EASYSERV_TEST_* variables for an isolated local test stack. See docs/TESTING.md.')
}

const run = randomBytes(4).toString('hex')
const password = randomBytes(14).toString('hex')
const image = new Blob([await readFile(new URL('../frontend/public/easyserv-mark.webp', import.meta.url))], { type: 'image/webp' })
const invalidImage = new Blob(['Not image data'], { type: 'image/png' })
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Tunis' }).format(new Date())
const day = new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${today}T12:00:00Z`))

function plusDays(days) {
  const date = new Date(`${today}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

async function call(path, { status = 200, method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json'
  const response = await fetch(`${origin}/api${path}`, {
    method, headers, body: body && !(body instanceof FormData) ? JSON.stringify(body) : body,
  })
  const result = await response.json()
  assert.equal(response.status, status, `${method} ${path} returned ${response.status}: ${result.message}`)
  assert.equal(result.success, status < 400)
  assert.equal(typeof result.message, 'string')
  return result
}

async function account(firstName) {
  const profile = {
    prenom: firstName, name: `QA ${run}`, email: `${firstName.toLowerCase()}-${run}@qa.easyserv.test`,
    password, phone: '+216 22 123 456', city: 'Monastir Centre',
  }
  const { data } = await call('/auth/register', { method: 'POST', body: { ...profile, role: 'admin' }, status: 201 })
  assert.equal(data.role, 'client')
  assert.equal(data.password_hash, undefined)
  assert.equal(data.email, profile.email)
  const { data: loggedIn } = await call('/auth/login', { method: 'POST', body: profile })
  assert.equal(loggedIn.user.id, data.id)
  return { profile, user: loggedIn.user, token: loggedIn.token }
}

function serviceBody(data, ...photos) {
  const form = new FormData()
  form.set('payload', JSON.stringify(data))
  for (const photo of photos) form.append('images[]', photo, 'user-supplied-name.png')
  return form
}

const health = await call('/health')
assert.equal(health.data.database, 'connected')
const cors = await fetch(`${origin}/api/profile`, {
  method: 'OPTIONS', headers: { Origin: browserOrigin, 'Access-Control-Request-Method': 'PUT', 'Access-Control-Request-Headers': 'authorization,content-type' },
})
assert.equal(cors.status, 204)
assert.equal(cors.headers.get('access-control-allow-origin'), browserOrigin)
assert.match(cors.headers.get('access-control-allow-headers'), /Authorization/)
const otherOrigin = await fetch(`${origin}/api/profile`, { method: 'OPTIONS', headers: { Origin: 'https://unlisted.example' } })
assert.equal(otherOrigin.status, 403)
assert.equal(otherOrigin.headers.get('access-control-allow-origin'), null)
await call('/profile', { method: 'POST', status: 405 })
await call('/missing-endpoint', { status: 404 })
await call('/profile', { status: 401 })
await call('/profile', { status: 401, token: 'not-a-token' })
await call('/auth/register', { method: 'POST', body: { email: 'invalid' }, status: 422 })

const provider = await account('Provider')
const client = await account('Client')
const other = await account('Other')
const outsider = await account('Outsider')
await call('/auth/register', { method: 'POST', body: client.profile, status: 409 })
await call('/auth/login', { method: 'POST', body: { email: client.profile.email, password: 'Incorrect password' }, status: 401 })
await call('/admin/dashboard', { token: client.token, status: 403 })
const { data: admin } = await call('/auth/login', { method: 'POST', body: { email: adminEmail, password: adminPassword } })
assert.equal(admin.user.role, 'admin')
await call('/profile/become-provider', { token: admin.token, method: 'POST', body: { bio: 'Unavailable to admin' }, status: 403 })
await call('/bookings', { token: admin.token, status: 403 })

const now = Math.floor(Date.now() / 1000)
const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
const payload = Buffer.from(JSON.stringify({ iss: 'easyserv-api', sub: String(client.user.id), ver: 0, iat: now - 60, exp: now - 5 })).toString('base64url')
const signature = createHmac('sha256', secret).update(`${header}.${payload}`).digest('base64url')
const expired = await call('/profile', { status: 401, token: `${header}.${payload}.${signature}` })
assert.equal(expired.code, 'session_expired')

const update = await call('/profile', { token: provider.token, method: 'PUT', body: { ...provider.profile, bio: 'Restoring household furniture.', city: 'Skanes', role: 'admin' } })
assert.equal(update.data.city, 'Skanes')
assert.equal(update.data.role, 'client')

const photoForm = photo => {
  const form = new FormData()
  form.append('photo', photo, 'profile.png')
  return form
}
await call('/profile/photo', { token: provider.token, method: 'POST', body: photoForm(invalidImage), status: 422 })
const old = await call('/profile/photo', { token: provider.token, method: 'POST', body: photoForm(image) })
const photo = await call('/profile/photo', { token: provider.token, method: 'POST', body: photoForm(image) })
assert.match(photo.data.profile_image, /^profiles\/[a-f0-9]{48}\.webp$/)
assert.notEqual(old.data.profile_image, photo.data.profile_image)
assert.equal((await fetch(`${origin}/uploads/${old.data.profile_image}`)).status, 404)
const avatar = await fetch(`${origin}/uploads/${photo.data.profile_image}`)
assert.equal(avatar.status, 200)
assert.equal(avatar.headers.get('content-type'), 'image/webp')
assert.equal((await avatar.arrayBuffer()).byteLength, image.size)

await call('/profile/become-provider', { token: provider.token, method: 'POST', body: {}, status: 422 })
for (const owner of [provider, other]) {
  const { data } = await call('/profile/become-provider', { token: owner.token, method: 'POST', body: { bio: 'Local repair and maintenance.' } })
  assert.equal(data.role, 'provider')
}
assert.equal((await call('/auth/me', { token: provider.token })).data.role, 'provider')
console.log('Accounts, role enforcement, JWT checks, profiles, CORS, and profile uploads passed.')

const fields = {
  title: `Furniture repair ${run}`, description: 'Test listing with multiple photos.', category: 'Plumbing',
  price: '42.50', city: 'Monastir Centre', contact_phone: '+216 22 123 456',
  location_1: 'Near the city centre', location_2: 'Second area',
  whatsapp_url: 'https://wa.me/21622123456', instagram_url: 'https://www.instagram.com/',
  availability: [{ day_name: day, start_time: '09:00', end_time: '17:00' }],
}
await call('/provider/services', { method: 'POST', token: client.token, body: fields, status: 403 })
await call('/provider/services', { method: 'POST', token: provider.token, body: { ...fields, price: -10 }, status: 422 })
await call('/provider/services', { method: 'POST', token: provider.token, body: { ...fields, instagram_url: 'invalid' }, status: 422 })
await call('/provider/services', { method: 'POST', token: provider.token, body: { ...fields, availability: [fields.availability[0], fields.availability[0]] }, status: 422 })
await call('/provider/services', { method: 'POST', token: provider.token, body: serviceBody(fields, image, invalidImage), status: 422 })
const { data: service } = await call('/provider/services', { method: 'POST', token: provider.token, body: serviceBody(fields, image, image), status: 201 })
assert.equal(service.user_id, provider.user.id)
assert.equal(service.images.length, 2)
assert.equal(service.availability[0].day_name, day)
assert.equal(service.images[0].image_path, service.image_path)
assert.notEqual(service.images[0].image_path, service.images[1].image_path)

const publicListing = await call(`/services/${service.id}`)
assert.equal(publicListing.data.provider_image, photo.data.profile_image)
assert.equal(publicListing.data.provider_name, `Provider QA ${run}`)
assert.equal(publicListing.data.price, '42.50')
assert.equal(publicListing.data.reputation.count, 0)
const query = new URLSearchParams({ category: 'Home Repair', title: run, provider: 'Provider', city: fields.city, min_price: '42', max_price: '43' })
assert.equal((await call(`/services?${query}`)).data.total, 1)
assert.equal((await call(`/services?title=${run}&max_price=1`)).data.total, 0)
await call('/services?min_price=5&max_price=1', { status: 422 })
assert((await call('/catalog')).data.cities.includes(fields.city))
await call(`/provider/services/${service.id}`, { method: 'PUT', token: other.token, body: fields, status: 403 })
await call(`/provider/services/${service.id}`, { method: 'DELETE', token: other.token, status: 403 })
await call(`/provider/services/${service.id}`, {
  method: 'PUT', token: provider.token, body: serviceBody({ ...fields, remove_image_ids: [service.images[0].id] }, invalidImage), status: 422,
})
const { data: unmodified } = await call(`/provider/services/${service.id}`, { token: provider.token })
assert.equal(unmodified.image_path, service.image_path)
const { data: edited } = await call(`/provider/services/${service.id}`, {
  method: 'PUT', token: provider.token, body: serviceBody({ ...fields, description: 'Edited furniture repair description.', remove_image_ids: [service.images[0].id] }, image),
})
assert.equal(edited.images.length, 2)
assert.equal(edited.image_path, service.images[1].image_path)
assert.equal((await fetch(`${origin}/uploads/${service.image_path}`)).status, 404)
assert.equal((await fetch(`${origin}/uploads/${edited.image_path}`, { method: 'HEAD' })).status, 200)

const { data: temporary } = await call('/provider/services', { method: 'POST', token: other.token, body: { ...fields, title: `Temporary ${run}`, price: null }, status: 201 })
assert.equal(temporary.price, null)
await call(`/provider/services/${temporary.id}`, { token: other.token, method: 'DELETE' })
await call(`/services/${temporary.id}`, { status: 404 })
console.log('Service creation, editing, photos, availability, searching, ownership, and soft deletion passed.')

const requestBooking = (token, bookingDate, status = 201) => call('/bookings', {
  token, status, method: 'POST', body: { service_id: service.id, booking_date: bookingDate },
})
const setStatus = (id, token, value, status = 200) => call(`/bookings/${id}/status`, {
  method: 'PATCH', token, status, body: { status: value },
})
const sendReview = (id, token, rating, status = 201) => call(`/bookings/${id}/review`, {
  method: 'POST', token, status, body: { rating, comment: 'Excellent service.' },
})
await requestBooking(provider.token, today, 403)
await requestBooking(admin.token, today, 403)
await requestBooking(client.token, plusDays(-1), 422)
await requestBooking(client.token, plusDays(1), 422)
await requestBooking(client.token, '2030-02-30', 422)
const { data: booking } = await requestBooking(client.token, today)
assert.equal(booking.status, 'pending')
await requestBooking(client.token, today, 409)
assert((await call('/notifications', { token: provider.token })).data.some(item => item.id === booking.id))
await call(`/notifications/${booking.id}`, { token: outsider.token, method: 'PUT', body: { status: 'pending' }, status: 404 })
await call(`/notifications/${booking.id}`, { token: provider.token, method: 'PUT', body: { status: 'pending' } })
assert(!(await call('/notifications', { token: provider.token })).data.some(item => item.id === booking.id))

const { data: providerAsClient } = await requestBooking(other.token, today)
assert.equal(providerAsClient.client_id, other.user.id)
assert.equal((await call('/bookings?view=sent', { token: other.token })).data.items[0].id, providerAsClient.id)
await call(`/bookings/${booking.id}`, { token: outsider.token, status: 404 })
await call('/bookings?view=received', { token: client.token, status: 403 })
await setStatus(booking.id, other.token, 'accepted', 404)
await setStatus(booking.id, client.token, 'accepted', 403)
await setStatus(booking.id, provider.token, 'completed', 409)
assert.equal((await setStatus(booking.id, provider.token, 'accepted')).data.status, 'accepted')
assert.equal((await setStatus(providerAsClient.id, provider.token, 'rejected')).data.status, 'rejected')
await setStatus(providerAsClient.id, provider.token, 'accepted', 409)
await sendReview(booking.id, client.token, 5, 409)

const { data: future } = await requestBooking(client.token, plusDays(7))
await setStatus(future.id, provider.token, 'accepted')
await setStatus(future.id, provider.token, 'completed', 422)
assert.equal((await setStatus(booking.id, provider.token, 'completed')).data.status, 'completed')
await sendReview(booking.id, outsider.token, 5, 404)
await sendReview(booking.id, client.token, 6, 422)
const { data: review } = await sendReview(booking.id, client.token, 5)
await sendReview(booking.id, client.token, 4, 409)
const { data: reviews } = await call(`/services/${service.id}/reviews`)
assert.equal(reviews.items[0].rating, 5)
assert.equal(reviews.items[0].reviewer, `Client QA ${run}`)
assert.deepEqual((await call(`/providers/${provider.user.id}`)).data.reputation, { average: 5, count: 1 })
assert((await call('/bookings?view=received', { token: provider.token })).data.items.some(item => item.id === booking.id && item.status === 'completed'))
console.log('Client and provider bookings, status transitions, notifications, and completed-booking reviews passed.')

const stats = (await call('/admin/dashboard', { token: admin.token })).data
assert(stats.users >= 5 && stats.services >= 2 && stats.bookings >= 3 && stats.reviews >= 1)
assert.equal((await call(`/admin/users?search=${client.profile.email}`, { token: admin.token })).data.total, 1)
assert.equal((await call(`/admin/services?search=${run}`, { token: admin.token })).data.total, 2)
assert.equal((await call(`/admin/bookings/${booking.id}`, { token: admin.token })).data.client_email, client.profile.email)
assert.equal((await call(`/admin/reviews/${review.id}`, { token: admin.token })).data.comment, 'Excellent service.')
const ban = (id, is_banned, status = 200) => call(`/admin/users/${id}/ban`, { method: 'PATCH', token: admin.token, body: { is_banned }, status })
await ban(admin.user.id, true, 403)
await ban(provider.user.id, true)
assert.equal((await call('/profile', { token: provider.token, status: 403 })).code, 'account_banned')
await call('/auth/login', { method: 'POST', body: provider.profile, status: 403 })
await call(`/services/${service.id}`, { status: 404 })
await ban(provider.user.id, false)
await call('/profile', { token: provider.token, status: 401 })
assert.equal((await call('/auth/login', { method: 'POST', body: provider.profile })).data.user.role, 'provider')
await call(`/services/${service.id}`)
await call(`/admin/reviews/${review.id}`, { method: 'DELETE', token: admin.token })
assert.equal((await call(`/services/${service.id}/reviews`)).data.total, 0)
assert.deepEqual((await call(`/providers/${provider.user.id}`)).data.reputation, { average: null, count: 0 })
await sendReview(booking.id, client.token, 4, 409)
await call(`/admin/services/${service.id}`, { method: 'DELETE', token: admin.token })
assert((await call(`/admin/services/${service.id}`, { token: admin.token })).data.deleted_at)
await call(`/services/${service.id}`, { status: 404 })
assert.equal((await fetch(`${origin}/uploads/${edited.image_path}`)).status, 404)
assert.equal((await call(`/bookings/${booking.id}`, { token: client.token })).data.status, 'completed')
await call('/auth/logout', { method: 'POST', token: client.token })
await call('/profile', { token: client.token, status: 401 })
console.log('Administrator monitoring, bans and unbans, moderation, history preservation, and logout passed.')
console.log(JSON.stringify({ run, admin: admin.user.id, provider: provider.user.id, client: client.user.id, service: service.id, booking: booking.id, providerAsClient: providerAsClient.id, review: review.id }))
