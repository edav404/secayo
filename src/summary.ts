import { colombiaTime, iso } from './time'

export type Interval = {
  start: string
  end: string
  status: 'ok' | 'partial' | 'down' | 'micro' | 'review' | 'foreign' | 'unknown'
}
export function monthRows(rows: Interval[], month: string) {
  const from = Date.parse(iso(month + '-01T00:00'))
  const next = new Date(from)
  next.setUTCMonth(next.getUTCMonth() + 1)
  const to = next.getTime()
  return rows.flatMap((row) => {
    const a = Math.max(from, Date.parse(row.start))
    const b = Math.min(to, Date.parse(row.end))
    return b <= a
      ? []
      : [{ ...row, start: new Date(a).toISOString(), end: new Date(b).toISOString(), ms: b - a }]
  })
}

export function recentMonths(now: number) {
  const options = new Set<string>()
  for (let days = 0; days <= 90; days++) {
    options.add(colombiaTime(now - days * 86400000).slice(0, 7))
  }
  return [...options]
}

export const monthLabel = (month: string) =>
  new Date(month + '-01T12:00Z').toLocaleDateString('es-CO', {
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Bogota',
  })
