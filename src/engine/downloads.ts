import { followUpDate } from './calendar'

function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

export async function downloadPdf(text: string): Promise<void> {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const margin = 20
  const lineHeight = 5.5
  const pageHeight = pdf.internal.pageSize.getHeight()
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(11)
  let y = margin
  for (const paragraph of text.replace(/\r\n?/g, '\n').split('\n')) {
    const heading = /^(HECHOS|SOLICITUDES|FUNDAMENTO Y RESPUESTA|SOPORTES|NOTIFICACIONES|Asunto:.*)$/.test(
      paragraph,
    )
    if (heading && y > pageHeight - margin - 3 * lineHeight) {
      pdf.addPage()
      y = margin
    }
    pdf.setFont('helvetica', heading ? 'bold' : 'normal')
    const lines = pdf.splitTextToSize(
      paragraph || ' ',
      pdf.internal.pageSize.getWidth() - margin * 2,
    ) as string[]
    for (const line of lines) {
      if (y > pageHeight - margin - lineHeight) {
        pdf.addPage()
        y = margin
      }
      pdf.text(line, margin, y)
      y += lineHeight
    }
  }
  const pages = pdf.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page)
    pdf.setFontSize(9)
    pdf.text(`${page} / ${pages}`, pdf.internal.pageSize.getWidth() / 2, pageHeight - 10, { align: 'center' })
  }
  pdf.save('reclamacion-internet-hogar.pdf')
}

// Fold at 75 octets, including the continuation space (RFC 5545).
function fold(line: string): string {
  const encoder = new TextEncoder()
  const lines: string[] = []
  let current = ''
  let length = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    if (length + size > 75) {
      lines.push(current)
      current = ' '
      length = 1
    }
    current += char
    length += size
  }
  lines.push(current)
  return lines.join('\r\n')
}

export function createIcs(filingDate: string, now: Date = new Date()): string {
  const due = followUpDate(filingDate).replaceAll('-', '')
  const stamp = now
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z')
  return (
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//SeCayo//Seguimiento//ES',
      'CALSCALE:GREGORIAN',
      'X-WR-TIMEZONE:America/Bogota',
      'BEGIN:VTIMEZONE',
      'TZID:America/Bogota',
      'BEGIN:STANDARD',
      'DTSTART:19700101T000000',
      'TZOFFSETFROM:-0500',
      'TZOFFSETTO:-0500',
      'TZNAME:COT',
      'END:STANDARD',
      'END:VTIMEZONE',
      'BEGIN:VEVENT',
      `UID:pqrs-${filingDate}-${stamp}@secayo.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=America/Bogota:${due}T090000`,
      `DTEND;TZID=America/Bogota:${due}T091500`,
      'SUMMARY:Revisar respuesta de la PQR de internet',
      `DESCRIPTION:Radicación ${filingDate}. Recordatorio inicial a los 15 días hábiles siguientes. Verifica respuesta y constancia. Si el operador informó pruebas motivadas puede disponer de 15 días hábiles adicionales. Este aviso no declara silencio administrativo positivo. Confirma festivos y fecha efectiva de radicación.`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Revisar respuesta de la PQR',
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ]
      .map(fold)
      .join('\r\n') + '\r\n'
  )
}

export function downloadIcs(filingDate: string): void {
  download(new Blob([createIcs(filingDate)], { type: 'text/calendar;charset=utf-8' }), 'seguimiento-pqr.ics')
}
