import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'

const image = fileURLToPath(new URL('../public/easyserv-mark.webp', import.meta.url))
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Tunis' }).format(new Date())
const day = new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${today}T12:00:00Z`))

function collectErrors(page, errors) {
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
}

async function signIn(page, email, password) {
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
}

// Names accept letters only, so the numeric run suffix is spelled with letters.
const lastNameOf = suffix => `QA ${String(suffix).replace(/\d/g, digit => 'abcdefghij'[digit])}`

async function register(page, firstName, suffix, password) {
  const email = `${firstName.toLowerCase()}-${suffix}@browser.easyserv.test`
  await page.goto('/register')
  await page.getByLabel('First name').fill(firstName)
  await page.getByLabel('Last name').fill(lastNameOf(suffix))
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Confirm password').fill(password)
  await page.getByLabel('Phone', { exact: true }).fill('+216 22 123 456')
  await page.getByLabel('City', { exact: true }).selectOption('Monastir')
  await page.getByRole('button', { name: 'Register', exact: true }).click()
  await expect(page.getByText('Account created. Sign in to continue.')).toBeVisible()
  await signIn(page, email, password)
  await expect(page).toHaveURL(/\/account$/)
  await expect(page.getByRole('heading', { name: 'My account', exact: true })).toBeVisible()
  return email
}

async function becomeProvider(page) {
  await page.getByRole('link', { name: 'Become a provider' }).click()
  await page.getByLabel('Provider bio').fill('I provide local service work in Monastir.')
  await page.getByRole('button', { name: 'Become a provider', exact: true }).click()
  await expect(page).toHaveURL(/\/provider\/dashboard$/)
  await expect(page.getByRole('heading', { name: 'Provider dashboard', exact: true })).toBeVisible()
}

async function fillService(page, title) {
  await page.getByLabel('Service title', { exact: true }).fill(title)
  await page.getByLabel('Description', { exact: true }).fill('Repair for furniture and household equipment.')
  await page.getByLabel('Category', { exact: true }).fill('Home Repair')
  await page.getByLabel('Price (TND)', { exact: true }).fill('40.50')
  await page.getByLabel('City', { exact: true }).fill('Monastir Centre')
  await page.getByLabel('Location 1').fill('Near the city centre')
  await page.getByLabel('Contact phone').fill('+216 22 123 456')
  await page.getByLabel('Service photos').setInputFiles(image)
  await page.getByLabel('Day', { exact: true }).selectOption(day)
  await page.getByRole('button', { name: 'Add availability' }).click()
}

async function book(page) {
  await page.getByLabel('Booking date', { exact: true }).fill(today)
  await page.getByRole('button', { name: 'Book this service' }).click()
  await expect(page.getByText('Booking request sent.')).toBeVisible()
}

test('homepage navigation and responsive public pages', async ({ page }) => {
  const errors = []
  collectErrors(page, errors)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Local Services Made Easy' })).toBeVisible()
  const hero = page.getByRole('img', { name: 'Illustration of six local professionals standing together' })
  await expect(hero).toBeVisible()
  await expect.poll(() => hero.evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('button', { name: 'Light theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: 'Dark theme' }).click()
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'How It Works' }).click()
  await expect(page).toHaveURL(/#how-it-works$/)
  await expect(page.getByRole('heading', { name: 'How it works', exact: true })).toBeInViewport()
  await page.getByRole('link', { name: 'Home Repair', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Explore services' })).toBeVisible()
  await expect(page.getByLabel('Category', { exact: true })).toHaveValue('Home Repair')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.getByLabel('Category', { exact: true })).toHaveValue('')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  expect(errors).toEqual([])
})

test('client, provider, provider-as-client, and administrator complete real workflows', async ({ browser }) => {
  const baseURL = new URL(process.env.EASYSERV_TEST_FRONTEND || 'http://127.0.0.1:4180')
  const adminEmail = process.env.EASYSERV_TEST_ADMIN_EMAIL
  const adminPassword = process.env.EASYSERV_TEST_ADMIN_PASSWORD
  if (!['localhost', '127.0.0.1'].includes(baseURL.hostname) || !adminEmail || !adminPassword) {
    throw new Error('Use an isolated local test stack and set the test admin credentials. See docs/TESTING.md.')
  }

  const errors = []
  const suffix = randomBytes(4).toString('hex')
  const password = randomBytes(15).toString('hex')
  const service = `Browser furniture repair ${suffix}`
  const contextOptions = { baseURL: baseURL.href, viewport: { width: 1440, height: 900 } }
  const contexts = await Promise.all(Array.from({ length: 4 }, () => browser.newContext(contextOptions)))
  const [provider, client, another, admin] = await Promise.all(contexts.map(context => context.newPage()))
  for (const page of [provider, client, another, admin]) collectErrors(page, errors)

  try {
    await register(provider, 'Amira', suffix, password)
    await provider.getByLabel('Bio').fill('My profile before provider setup.')
    await provider.getByRole('button', { name: 'Update profile' }).click()
    await expect(provider.getByText('Profile updated.', { exact: true })).toBeVisible()
    await provider.getByLabel('Profile photo').setInputFiles(image)
    await provider.getByRole('button', { name: 'Upload profile photo' }).click()
    await expect(provider.getByText('Profile photo updated.', { exact: true })).toBeVisible()
    await expect(provider.locator('.account-summary .avatar')).toHaveAttribute('src', /^\/uploads\/profiles\//)
    await becomeProvider(provider)
    await provider.setViewportSize({ width: 390, height: 844 })
    expect(await provider.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    await provider.setViewportSize({ width: 1440, height: 900 })

    await fillService(provider, service)
    await provider.getByRole('button', { name: 'Publish service' }).click()
    await expect(provider.getByText('Service published.')).toBeVisible()
    await provider.getByRole('link', { name: 'My services', exact: true }).click()
    await provider.getByRole('link', { name: 'Edit service', exact: true }).click()
    await expect(provider.getByRole('heading', { name: 'Edit service' })).toBeVisible()
    await provider.getByLabel('Description').fill('Edited service description from the provider dashboard.')
    await provider.getByLabel('Service photos').setInputFiles(image)
    await provider.getByRole('button', { name: 'Save changes' }).click()
    await expect(provider.getByText('Service updated.', { exact: true })).toBeVisible()

    await provider.getByRole('link', { name: 'Add service', exact: true }).click()
    await fillService(provider, `Temporary browser listing ${suffix}`)
    await provider.getByRole('button', { name: 'Publish service' }).click()
    const temporary = provider.locator('.owned-service').filter({ hasText: `Temporary browser listing ${suffix}` })
    await temporary.getByRole('button', { name: 'Remove service' }).click()
    await provider.getByRole('dialog').getByRole('button', { name: 'Remove service' }).click()
    await expect(provider.getByText('Service removed from the marketplace.')).toBeVisible()

    const email = await register(client, 'Leila', suffix, password)
    await client.goto('/admin')
    await expect(client.getByText('Access restricted')).toBeVisible()
    await client.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Explore Services' }).click()
    await client.getByLabel('Service title').fill(suffix)
    await client.getByLabel('Provider name').fill('Amira')
    await client.getByLabel('Category').selectOption('Home Repair')
    await client.getByLabel('City').selectOption('Monastir Centre')
    await client.getByLabel('Minimum price (TND)').fill('40')
    await client.getByLabel('Maximum price (TND)').fill('41')
    await client.getByRole('button', { name: 'Search', exact: true }).click()
    await expect(client.getByText('1 service found')).toBeVisible()
    await client.getByRole('heading', { name: service }).getByRole('link').click()
    const servicePage = new URL(client.url()).pathname
    await expect(client.getByText('Edited service description from the provider dashboard.')).toBeVisible()
    await client.getByRole('button', { name: 'Show photo 2' }).click()
    await expect(client.getByRole('button', { name: 'Show photo 2' })).toHaveAttribute('aria-pressed', 'true')
    const photo = client.getByRole('img', { name: `${service}, photo 2` })
    await expect.poll(() => photo.evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
    await client.setViewportSize({ width: 390, height: 844 })
    expect(await client.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    await book(client)
    await client.getByRole('link', { name: 'View my bookings', exact: true }).click()
    await expect(client.getByText('Pending', { exact: true })).toBeVisible()

    await register(another, 'Ilyes', suffix, password)
    await becomeProvider(another)
    await another.goto(servicePage)
    await book(another)
    await another.getByRole('link', { name: 'View my bookings', exact: true }).click()
    await expect(another.getByText('Pending', { exact: true })).toBeVisible()

    await provider.goto(servicePage)
    await expect(provider.getByText('This is your own service.')).toBeVisible()
    await provider.goto('/provider/bookings')
    const firstRequest = provider.locator('.booking-card').filter({ hasText: `Leila ${lastNameOf(suffix)}` })
    await firstRequest.getByRole('link', { name: 'View booking details' }).click()
    await expect(provider).toHaveURL(/\/bookings\/\d+$/)
    await expect(provider.getByRole('heading', { name: 'Booking details' })).toBeVisible()
    await provider.getByRole('button', { name: 'Accept', exact: true }).click()
    await expect(provider.getByText('Booking accepted.', { exact: true })).toBeVisible()
    await provider.getByRole('button', { name: 'Mark complete' }).click()
    await provider.getByRole('dialog').getByRole('button', { name: 'Mark complete' }).click()
    await expect(provider.getByText('Booking completed.', { exact: true })).toBeVisible()
    await provider.getByRole('link', { name: 'Back to bookings' }).click()
    const secondRequest = provider.locator('.booking-card').filter({ hasText: `Ilyes ${lastNameOf(suffix)}` })
    await secondRequest.getByRole('button', { name: 'Reject', exact: true }).click()
    await provider.getByRole('dialog').getByRole('button', { name: 'Reject booking' }).click()
    await expect(secondRequest.getByText('Rejected', { exact: true })).toBeVisible()

    await client.reload()
    await expect(client.getByText('Completed', { exact: true })).toBeVisible()
    await expect(client.getByRole('complementary', { name: 'Booking updates' })).toBeVisible()
    await client.getByRole('button', { name: 'Leave a review' }).click()
    await client.getByLabel('Rating').selectOption('5')
    await client.getByLabel('Comment').fill('Excellent repair work, performed as agreed.')
    await client.getByRole('button', { name: 'Submit review' }).click()
    await expect(client.getByText('Review submitted.', { exact: true })).toBeVisible()
    await client.goto(servicePage)
    await expect(client.getByText('Excellent repair work, performed as agreed.')).toBeVisible()
    await client.getByRole('link', { name: `Amira ${lastNameOf(suffix)}` }).click()
    await expect(client).toHaveURL(/\/providers\/\d+$/)
    await expect(client.locator('.provider-profile').getByText('5.0 / 5', { exact: true })).toBeVisible()
    await client.close()

    await admin.goto('/login')
    await signIn(admin, adminEmail, adminPassword)
    await expect(admin).toHaveURL(/\/admin$/)
    await expect(admin.locator('.admin-stat')).toHaveCount(4)
    await admin.goto('/provider/dashboard')
    await expect(admin.getByText('Access restricted')).toBeVisible()
    await admin.goto('/admin/users')
    await admin.getByLabel('Search users').fill(email)
    await admin.getByRole('button', { name: 'Search', exact: true }).click()
    await expect(admin.getByText('1 user found')).toBeVisible()
    await admin.getByRole('link', { name: 'View', exact: true }).click()
    await expect(admin.getByRole('heading', { name: 'User details' })).toBeVisible()
    await expect(admin.getByText(email)).toBeVisible()
    await admin.getByRole('button', { name: 'Ban user', exact: true }).click()
    await admin.getByRole('dialog').getByRole('button', { name: 'Ban user' }).click()
    await expect(admin.getByText('Account banned.', { exact: true })).toBeVisible()
    await admin.getByRole('button', { name: 'Unban user', exact: true }).click()
    await admin.getByRole('dialog').getByRole('button', { name: 'Unban user' }).click()
    await expect(admin.getByText('Account unbanned.', { exact: true })).toBeVisible()

    const sections = admin.getByRole('navigation', { name: 'Administration sections' })
    await sections.getByRole('link', { name: 'Bookings', exact: true }).click()
    const bookingRow = admin.getByRole('row').filter({ hasText: `Leila ${lastNameOf(suffix)}` })
    await bookingRow.getByRole('link', { name: 'View' }).click()
    await expect(admin.getByRole('heading', { name: 'Booking details' })).toBeVisible()
    await expect(admin.getByRole('link', { name: service })).toBeVisible()
    await expect(admin.getByText(email)).toBeVisible()

    await sections.getByRole('link', { name: 'Reviews', exact: true }).click()
    const reviewRow = admin.getByRole('row').filter({ hasText: `Leila ${lastNameOf(suffix)}` })
    await reviewRow.getByRole('button', { name: 'Remove review' }).click()
    await admin.getByRole('dialog').getByRole('button', { name: 'Remove review' }).click()
    await expect(reviewRow.getByText('Removed', { exact: true })).toBeVisible()

    await sections.getByRole('link', { name: 'Services', exact: true }).click()
    await admin.getByLabel('Search services').fill(service)
    await admin.getByRole('button', { name: 'Search', exact: true }).click()
    await expect(admin.getByText('1 service found')).toBeVisible()
    await admin.getByRole('link', { name: 'View', exact: true }).click()
    await expect(admin.getByRole('heading', { name: 'Service details' })).toBeVisible()
    await expect(admin.getByText('Edited service description from the provider dashboard.')).toBeVisible()
    await admin.getByRole('button', { name: 'Remove service' }).click()
    await admin.getByRole('dialog').getByRole('button', { name: 'Remove service' }).click()
    await expect(admin.getByText('Service removed from the marketplace.')).toBeVisible()

    await admin.setViewportSize({ width: 390, height: 844 })
    await admin.getByRole('link', { name: 'Back to services' }).click()
    const table = admin.getByRole('region', { name: 'Services table' })
    await expect(table).toBeVisible()
    expect(await admin.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    expect(await table.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true)

    await admin.getByRole('button', { name: 'Open menu' }).click()
    await admin.getByRole('button', { name: 'Log out' }).click()
    await expect(admin).toHaveURL(/\/login$/)
    expect(errors).toEqual([])
  } finally {
    await Promise.all(contexts.map(context => context.close()))
  }
})
