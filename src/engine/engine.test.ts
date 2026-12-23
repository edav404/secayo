import { describe, expect, it, vi } from 'vitest'
import { generateClaim, followUpDate, withOutages, requests, type Claim } from './index'
import { colombianHolidays } from './calendar'
import { createIcs } from './downloads'

const claim: Claim = {
  operator: 'Operador local',
  outages: [{ start: '2026-12-01T12:00:00Z', end: null, source: 'observed' }],
  impact: 'No pude estudiar',
  ticket: 'RAD-123',
  description: 'Interrupciones reiteradas',
  requests: [...requests],
  name: 'Persona de prueba',
  documentType: 'CE',
  document: '123',
  phone: '3000000000',
  email: 'persona@example.com',
  address: 'Calle de prueba',
  city: 'Medellín',
  contract: '',
}
const now = new Date('2026-12-01T13:00:00Z')

describe('generación de PQR', () => {
  it('es determinística, no muta y diferencia observación de causa acreditada', () => {
    const before = JSON.stringify(claim)
    const result = generateClaim(claim, now)
    expect(result).toEqual(generateClaim(claim, now))
    expect(JSON.stringify(claim)).toBe(before)
    expect(result.full).toContain('contrato o cuenta [COMPLETAR]')
    expect(result.full).toContain('no acredita por sí sola una falla del operador')
    expect(result.full).toContain('con documento CE 123')
    expect(result.full).toContain('Teléfono: 3000000000')
    expect(result.short).toContain('CE 123')
    expect(result.short).toContain('Teléfono: 3000000000')
    expect(result.full).toContain('07:00')
    expect(result.full).toContain('08:00')
    expect(result.full).toContain('No pude estudiar')
    expect(result.full).toContain('RAD-123')
    expect(result.short.length).toBeLessThan(result.full.length)
    expect(result.full).toContain('15 días hábiles adicionales')
    expect(result.full).toContain('10 días hábiles')
    expect(result.full).toContain('no interpone anticipadamente recursos')
  })
  it('dirige la PQR de Movistar a la empresa prestadora y conserva los demás nombres', () => {
    const company = 'Colombia Telecomunicaciones S.A. ESP BIC (Tigo, antes Movistar)'
    const movistar = generateClaim({ ...claim, operator: 'Movistar' }, now)
    expect(movistar.full).toContain('Señores ' + company)
    expect(movistar.short).toContain('PQR ante ' + company)
    expect(generateClaim({ ...claim, operator: 'Claro' }, now).full).toContain('Señores Claro\n')
    expect(generateClaim(claim, now).full).toContain('Señores Operador local\n')
  })
  it('rechaza fechas futuras y períodos invertidos', () => {
    expect(() =>
      generateClaim(
        { ...claim, outages: [{ start: '2027-01-01T00:00:00Z', end: null, source: 'manual' }] },
        now,
      ),
    ).toThrow()
    expect(() =>
      generateClaim(
        {
          ...claim,
          outages: [{ start: '2026-12-01T12:00:00Z', end: '2026-12-01T11:00:00Z', source: 'manual' }],
        },
        now,
      ),
    ).toThrow()
  })
  it('evita duplicar la duración de periodos superpuestos', () => {
    expect(() => generateClaim({ ...claim, outages: [...claim.outages, ...claim.outages] }, now)).toThrow(
      /superpuestos/,
    )
  })
  it('solicita restablecer solo mientras la falla continúa y respeta la elección manual', () => {
    const ended = [{ ...claim.outages[0], end: '2026-12-01T12:30:00Z' }]
    const restored = withOutages(claim, ended)
    expect(restored.requests).toEqual(requests.slice(1))
    expect(withOutages(restored, claim.outages).requests).toEqual(requests)
    const chosen = { ...restored, requests: [...requests] }
    expect(withOutages(chosen, [...ended]).requests).toEqual(requests)
    const fewer = { ...claim, requests: requests.slice(0, 2) }
    expect(withOutages(fewer, ended).requests).toEqual([requests[1]])
  })
  it('mantiene solicitudes seleccionadas y admite nombre de operador libre', () => {
    const result = generateClaim({ ...claim, requests: ['Mi solicitud particular'] }, now)
    expect(result.full).toContain('Señores Operador local')
    expect(result.full).toContain('1. Mi solicitud particular')
    expect(result.full).not.toContain('1. Restablecer')
    expect(result.short).not.toContain('compensación')
    expect(result.full).not.toContain('compensación')
    expect(result.short).toContain('Mi solicitud particular')
    expect(result.full).toContain('Duración total reportada: 1 h 0 min')
  })
})

describe('calendario colombiano y recordatorio', () => {
  it('excluye radicación, fines de semana y festivos al cambiar de año', () => {
    expect(followUpDate('2025-12-19')).toBe('2026-01-14')
  })
  it('excluye jueves y viernes santos y el lunes de San José', () => {
    expect(followUpDate('2026-03-16')).toBe('2026-04-09')
    expect(colombianHolidays(2026).has('2026-04-02')).toBe(true)
    expect(colombianHolidays(2026).has('2026-04-03')).toBe(true)
    expect(colombianHolidays(2026).has('2026-05-18')).toBe(true)
    expect(colombianHolidays(2026).has('2026-06-08')).toBe(true)
    expect(colombianHolidays(2026).has('2026-06-15')).toBe(true)
    expect(colombianHolidays(2026).has('2026-07-13')).toBe(true)
    expect(colombianHolidays(2025).has('2025-07-14')).toBe(false)
  })
  it.each(['2026-02-30', '2026-2-01', 'invalid', '2026-13-01'])('rechaza fecha inválida %s', (value) => {
    expect(() => followUpDate(value)).toThrow()
  })
  it('exporta zona horaria, alarma y líneas UTF-8 plegadas', () => {
    const ics = createIcs('2025-12-19', now)
    expect(ics).toContain('DTSTART;TZID=America/Bogota:20260114T090000')
    expect(ics).toContain('BEGIN:VALARM')
    expect(ics).toContain('TRIGGER:PT0M')
    expect(ics).toContain('DTSTAMP:20261201T130000Z')
    for (const line of ics.split('\r\n'))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    expect(ics.endsWith('\r\n')).toBe(true)
    expect(ics).not.toContain(claim.name)
  })
})

const pdf = vi.hoisted(() => ({
  internal: { pageSize: { getHeight: () => 297, getWidth: () => 210 } },
  setFont: vi.fn(),
  setFontSize: vi.fn(),
  splitTextToSize: vi.fn((value: string) => [value]),
  text: vi.fn(),
  addPage: vi.fn(),
  getNumberOfPages: () => 3,
  setPage: vi.fn(),
  save: vi.fn(),
}))
vi.mock('jspdf', () => ({
  jsPDF: class {
    constructor() {
      return pdf
    }
  },
}))

it('pagina PDF y conserva el texto editado sin regenerar la reclamación', async () => {
  const { downloadPdf } = await import('./downloads')
  const edited = Array.from({ length: 100 }, (_, index) => `Línea editada ${index}`).join('\n')
  await downloadPdf(edited)
  expect(pdf.addPage).toHaveBeenCalled()
  expect(pdf.text).toHaveBeenCalledWith('Línea editada 99', 20, expect.any(Number))
  expect(pdf.save).toHaveBeenCalledWith('reclamacion-internet-hogar.pdf')
})
