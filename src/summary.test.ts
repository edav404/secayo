import { operators } from './data/operators'
import { expect, it } from 'vitest'
import { monthRows, recentMonths } from './summary'
import { validateOutages } from './time'

it('separa las caídas en la medianoche colombiana sin duplicar tiempo', () => {
  const rows = [{ start: '2026-01-01T04:59:00Z', end: '2026-01-01T05:02:00Z', status: 'down' as const }]
  expect(monthRows(rows, '2025-12')[0].ms).toBe(60000)
  expect(monthRows(rows, '2026-01')[0].ms).toBe(120000)
  expect(monthRows(rows, '2026-02')).toEqual([])
  expect(recentMonths(Date.parse('2026-01-01T04:30:00Z'))[0]).toBe('2025-12')
})

it('rechaza solapamientos, fechas futuras y periodos vacíos', () => {
  const first = { start: '2026-01-01T01:00:00Z', end: '2026-01-01T02:00:00Z', source: 'manual' as const }
  const now = Date.parse('2026-01-01T03:00:00Z')
  expect(validateOutages([first, { ...first, start: first.end, end: null }], now)).toBe('')
  expect(validateOutages([first, first], now)).toContain('superpuestos')
  expect(validateOutages([first], now - 7200000)).toContain('futuro')
  expect(validateOutages([{ ...first, start: '' }], now)).toContain('Completa')
})

it('enlaza documentos oficiales por HTTPS para cada operador identificado', () => {
  for (const { name, documents = [] } of operators.filter((o) => o.name !== 'Otro')) {
    expect(documents.length, name).toBeGreaterThan(0)
    for (const { url } of documents)
      expect(new URL(url).hostname + new URL(url).protocol).toMatch(
        /(^|\.)(tigo\.com\.co|claro\.com\.co|movistar\.com\.co|movistar\.co|etb\.com|somosinternet\.com)https:$/,
      )
  }
})
