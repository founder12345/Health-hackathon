export const DAY = 86_400_000

export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY)

export const startOfDay = (d: Date) => {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export const daysBetween = (a: Date | string, b: Date | string) =>
  Math.round((startOfDay(new Date(b)).getTime() - startOfDay(new Date(a)).getTime()) / DAY)

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', opts)

export const formatDate = (d: string | Date) => fmt({ day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d))
export const formatShort = (d: string | Date) => fmt({ day: 'numeric', month: 'short' }).format(new Date(d))
export const formatWeekday = (d: string | Date) => fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(d))
export const formatMonth = (d: string | Date) => fmt({ month: 'long', year: 'numeric' }).format(new Date(d))

export const relativeDays = (from: string | Date, now: Date) => {
  const n = daysBetween(from, now)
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
