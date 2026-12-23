import type { Outage } from './engine'

export const colombiaTime = (time = Date.now()) => new Date(time - 5 * 3600000).toISOString().slice(0, 16)
export const iso = (local: string) => new Date(local + ':00-05:00').toISOString()
export const duration = (ms: number) => {
  const minutes = Math.floor(Math.max(ms, 0) / 60000)
  return minutes === 0 && ms > 0
    ? 'Menos de 1 min'
    : Math.floor(minutes / 60) + ' h ' + (minutes % 60) + ' min'
}
export function validateOutages(rows: Outage[], now: number) {
  if (!rows.length) return 'Registra al menos una interrupción.'
  const times = rows
    .map((row) => ({ start: Date.parse(row.start), end: row.end === null ? now : Date.parse(row.end) }))
    .sort((a, b) => a.start - b.start)
  for (const [index, row] of times.entries()) {
    if (!Number.isFinite(row.start + row.end)) return 'Completa las fechas de la interrupción.'
    if (row.start > now || row.end > now) return 'Las fechas no pueden estar en el futuro.'
    if (row.start >= row.end) return 'El fin debe ser posterior al inicio.'
    if (index > 0 && times[index - 1].end > row.start)
      return 'Hay caídas con horarios superpuestos. Ajusta las fechas para no sumar minutos dos veces.'
  }
  return ''
}
