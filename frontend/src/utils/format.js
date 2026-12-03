export const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const cash = new Intl.NumberFormat('en-TN', { maximumFractionDigits: 2 })
const calendarFormat = { day: 'numeric', month: 'short', year: 'numeric' }
const dates = new Intl.DateTimeFormat('en-GB', { ...calendarFormat, timeZone: 'UTC' })
const localDates = new Intl.DateTimeFormat('en-GB', { ...calendarFormat, timeZone: import.meta.env.EASYSERV_TIMEZONE })
const timestamps = new Intl.DateTimeFormat('en-GB', {
  ...calendarFormat, hour: '2-digit', minute: '2-digit',
  timeZone: import.meta.env.EASYSERV_TIMEZONE,
})
const weekdays = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' })
const parseTimestamp = value => new Date(`${value.replace(' ', 'T')}Z`)

export const nameOf = user => [user.prenom, user.name].filter(Boolean).join(' ')
export const money = value => value == null ? 'Price on request' : `${cash.format(Number(value))} TND`
export function dateLabel(date) {
  if (!date) return '—'
  if (date.length > 10) return localDates.format(parseTimestamp(date))
  return dates.format(new Date(`${date}T12:00:00Z`))
}
export const timestamp = date => date ? timestamps.format(parseTimestamp(date)) : '—'
export const weekday = date => weekdays.format(new Date(`${date}T12:00:00Z`))
export const timeLabel = time => time.slice(0, 5)
export const titleCase = word => word ? word.charAt(0).toUpperCase() + word.slice(1) : ''
