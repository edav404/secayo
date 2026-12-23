import { validateOutages } from '../time'
import { operators, requests } from '../data/operators'

export type Outage = { start: string; end: string | null; source: 'manual' | 'observed' }
export const documentTypes = ['CC', 'CE', 'PPT', 'NIT'] as const
export type DocumentType = (typeof documentTypes)[number]
export type Claim = {
  operator: string
  outages: Outage[]
  impact: string
  ticket: string
  description: string
  requests: string[]
  name: string
  documentType: DocumentType
  document: string
  phone: string
  email: string
  address: string
  city: string
  contract: string
}

const field = (value: string): string => value.trim() || '[COMPLETAR]'

const isOngoing = (outages: Outage[]): boolean => outages.some((outage) => outage.end === null)

// Restoring service only applies while an outage is ongoing. Later manual choices are kept.
export function withOutages(claim: Claim, outages: Outage[]): Claim {
  const ongoing = isOngoing(outages)
  if (ongoing === isOngoing(claim.outages)) return { ...claim, outages }
  const restore = requests[0]
  return {
    ...claim,
    outages,
    requests: requests.filter((r) => (r === restore ? ongoing : claim.requests.includes(r))),
  }
}

const formatter = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})
const display = (date: Date): string => formatter.format(date)

function outageText(outage: Outage, now: Date): string {
  const start = new Date(outage.start)
  const end = outage.end === null ? now : new Date(outage.end)
  if (
    !outage.start.endsWith('Z') ||
    (outage.end !== null && !outage.end.endsWith('Z')) ||
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    end < start ||
    start > now ||
    end > now
  ) {
    throw new Error('Revisa las fechas de las interrupciones: deben ser ISO UTC, ordenadas y no futuras.')
  }
  const source =
    outage.source === 'manual'
      ? 'registro manual del usuario'
      : 'observación local del dispositivo; no acredita por sí sola una falla del operador'
  return `Desde ${display(start)} hasta ${outage.end === null ? `la elaboración de este escrito (${display(now)}); sin restablecimiento reportado` : display(end)}. Fuente: ${source}.`
}

export function generateClaim(claim: Claim, now: Date): { full: string; short: string } {
  const addressee = operators.find((o) => o.name === claim.operator)?.addressee ?? field(claim.operator)
  const id = claim.documentType + ' ' + field(claim.document)
  if (!Number.isFinite(now.getTime())) throw new Error('La fecha de elaboración no es válida.')
  const issue = validateOutages(claim.outages, now.getTime())
  if (issue) throw new Error(issue)
  const outages = claim.outages.map((outage) => outageText(outage, now))
  const facts = outages.length
    ? outages.map((value, index) => `${index + 1}. ${value}`).join('\n')
    : '[COMPLETAR: fechas y horas de las interrupciones]'
  const demands = claim.requests.length
    ? claim.requests.map((value, index) => `${index + 1}. ${field(value)}`).join('\n')
    : '[COMPLETAR: solicitudes]'
  const optional = [
    claim.description.trim() && 'Descripción: ' + claim.description.trim(),
    claim.impact.trim() && 'Afectación: ' + claim.impact.trim(),
    claim.ticket.trim() && 'Ticket previo: ' + claim.ticket.trim(),
  ]
    .filter(Boolean)
    .join('\n')
  const total = claim.outages.reduce(
    (ms, outage) => ms + (outage.end ? Date.parse(outage.end) : now.getTime()) - Date.parse(outage.start),
    0,
  )
  const elapsed =
    Math.floor(total / 3600000) +
    ' h ' +
    (Math.floor(total / 60000) % 60) +
    ' min ' +
    (Math.floor(total / 1000) % 60) +
    ' s'
  const full = `${field(claim.city)}, ${display(now)} (hora de Colombia)

Señores ${addressee}
Área de Peticiones, Quejas y Reclamos
Asunto: PQR por interrupciones del servicio de internet hogar

Yo, ${field(claim.name)}, identificado(a) con documento ${id}, usuario(a) del servicio asociado al contrato o cuenta ${field(claim.contract)}, presento la siguiente reclamación.

HECHOS
Dirección del servicio: ${field(claim.address)}, ${field(claim.city)}.
Periodos reportados en hora de Colombia:
${facts}
Duración total reportada: ${elapsed}.${optional ? '\n' + optional : ''}
Solicito contrastar estos registros con los datos técnicos del operador para establecer la causa, la duración y la responsabilidad de las interrupciones.

SOLICITUDES
${demands}

FUNDAMENTO Y RESPUESTA
Invoco el Régimen de Protección de los Derechos de los Usuarios de Servicios de Comunicaciones de la Resolución CRC 5050 de 2016, en su versión compilada y sus modificaciones. Esta solicitud no establece la responsabilidad del operador ni liquida valores.
Solicito respuesta de fondo dentro de los 15 días hábiles siguientes a la presentación. Si se requieren pruebas, solicito informar sus razones y la ampliación de hasta 15 días hábiles adicionales. El silencio administrativo positivo procede si no se recibe respuesta dentro del término aplicable; sus efectos deben hacerse efectivos dentro de las siguientes 72 horas, conforme al artículo 2.1.24.3.
Si la decisión versa sobre negativa del contrato, suspensión, terminación, corte o facturación, solicito informar los recursos procedentes: reposición y, si se solicita, en subsidio apelación ante la SIC, presentados simultáneamente ante el operador dentro de los 10 días hábiles siguientes a la comunicación de la decisión. Este escrito es una reclamación inicial y no interpone anticipadamente recursos.

SOPORTES
Registros de interrupciones descritos. Adjuntaré los soportes disponibles y revisaré su correspondencia antes de radicar. Las observaciones locales no sustituyen un diagnóstico técnico del operador.

NOTIFICACIONES
Correo: ${field(claim.email)}
Teléfono: ${field(claim.phone)}
Dirección: ${field(claim.address)}, ${field(claim.city)}

Atentamente,
${field(claim.name)}
Documento: ${id}
Contrato o cuenta: ${field(claim.contract)}`
  const titles = [
    'restablecer el servicio',
    'verificar y aplicar la compensación que proceda',
    'entregar constancia y CUN cuando corresponda',
    'dejar constancia y verificar el incumplimiento',
  ]
  const selected = claim.requests.map((r) => titles[requests.indexOf(r)] ?? r)
  const periods = claim.outages
    .slice(0, 3)
    .map(
      (o) =>
        display(new Date(o.start)) + ' a ' + (o.end ? display(new Date(o.end)) : 'la fecha de este mensaje'),
    )
  const short = [
    'Hola, quiero radicar una PQR ante ' + addressee + ' por fallas de internet hogar.',
    field(claim.name) + ', documento ' + id + ', contrato ' + field(claim.contract) + '.',
    field(claim.address) + ', ' + field(claim.city) + '.',
    periods.join('; ') +
      (outages.length > 3
        ? ' y ' + (outages.length - 3) + ' interrupciones más, detalladas en la carta'
        : '') +
      '.',
    'Tiempo reportado: ' + elapsed + '. Solicito contrastar los registros con el informe técnico.',
    claim.ticket.trim() && 'Ticket previo: ' + claim.ticket.trim(),
    'Solicito ' + selected.join(', ') + '.',
    'Por favor, envíen la respuesta a ' + field(claim.email) + '. Teléfono: ' + field(claim.phone) + '.',
  ]
    .filter(Boolean)
    .join('\n')
  return { full, short }
}
