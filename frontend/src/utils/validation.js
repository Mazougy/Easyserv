// Keep GOVERNORATES in sync with Catalog::GOVERNORATES in backend/src/Services/Catalog.php.
export const GOVERNORATES = [
  'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba', 'Kairouan',
  'Kasserine', 'Kébili', 'Kef', 'Mahdia', 'Manouba', 'Médenine', 'Monastir', 'Nabeul',
  'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse', 'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan',
]

const clean = value => String(value ?? '').trim()

export function validateName(value, label) {
  const text = clean(value)
  if (!text) return `${label} is required.`
  if (text.length < 2) return `${label} must contain at least 2 letters.`
  if (text.length > 50) return `${label} must be 50 characters or fewer.`
  if (!/^\p{L}[\p{L}\p{M} '.-]*$/u.test(text)) return `${label} can contain letters only, with no digits or symbols.`
  return ''
}

export function validateEmail(value) {
  const text = clean(value)
  if (!text) return 'Email is required.'
  if (text.length > 254) return 'Email is too long.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text)) return 'Enter a valid email address, like name@gmail.com.'
  return ''
}

export function validatePassword(value) {
  const text = String(value ?? '')
  if (!text) return 'Password is required.'
  if (text.length < 8) return 'Use at least 8 characters.'
  if (text.length > 72) return 'Use 72 characters or fewer.'
  return ''
}

export function validateConfirm(password, confirmation) {
  if (!confirmation) return 'Confirm your password.'
  return password === confirmation ? '' : 'The two passwords do not match.'
}

export function validatePhone(value) {
  const text = clean(value)
  if (!text) return 'Phone number is required.'
  const tunisian = 'Enter a Tunisian number: 8 digits starting with 2, 3, 4, 5, 7 or 9, with an optional +216.'
  if (!/^(?:(?:\+|00)?216)?[\d ().-]+$/.test(text)) return tunisian
  let digits = text.replace(/\D/g, '')
  if (/^(?:00)?216\d{8}$/.test(digits)) digits = digits.slice(-8)
  if (!/^[2-579]\d{7}$/.test(digits)) return tunisian
  return ''
}

export function validateCity(value) {
  if (!clean(value)) return 'Choose your governorate.'
  return GOVERNORATES.includes(value) ? '' : 'Choose a governorate from the list.'
}

/** Runs each rule against the submitted values and returns only the fields that failed. */
export function collectErrors(values, rules) {
  const errors = {}
  for (const [field, rule] of Object.entries(rules)) {
    const message = rule(values[field], values)
    if (message) errors[field] = message
  }
  return errors
}

export const identityRules = {
  prenom: value => validateName(value, 'First name'),
  name: value => validateName(value, 'Last name'),
  email: validateEmail,
  phone: validatePhone,
  city: validateCity,
}
