export const DAY = 86_400_000

export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY)

export const startOfDay = (d: Date) => {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

const displayDate = (input: Date | string) =>
  typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)
    ? new Date(`${input}T12:00:00`)
    : new Date(input)

export const daysBetween = (a: Date | string, b: Date | string) =>
  Math.round((startOfDay(displayDate(b)).getTime() - startOfDay(displayDate(a)).getTime()) / DAY)

const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('en-GB', options)
  return (value: string | Date) => {
    const date = displayDate(value)
    return Number.isNaN(date.getTime()) ? 'Date unavailable' : format.format(date)
  }
}

export const formatDate = formatter({ day: 'numeric', month: 'short', year: 'numeric' })
export const formatShort = formatter({ day: 'numeric', month: 'short' })
export const formatWeekday = formatter({ weekday: 'long', day: 'numeric', month: 'short' })
export const formatMonth = formatter({ month: 'long', year: 'numeric' })

export const relativeDays = (from: string | Date, now: Date) => {
  const n = daysBetween(from, now)
  if (!Number.isFinite(n)) return 'date unavailable'
  if (n === 0) return 'today'
  if (n === 1) return 'yesterday'
  if (n === -1) return 'tomorrow'
  if (n > 1) return n < 14 ? `${n} days ago` : n < 60 ? `${Math.round(n / 7)} weeks ago` : `${Math.round(n / 30)} months ago`
  const m = -n
  return m < 14 ? `in ${m} days` : m < 60 ? `in ${Math.round(m / 7)} weeks` : `in ${Math.round(m / 30)} months`
}

export const isoDate = (d: Date) => {
  const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return x.toISOString().slice(0, 10)
}
