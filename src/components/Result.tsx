import { useState } from 'react'
import { BookOpen, CalendarPlus, Copy, Download, ExternalLink, ShieldCheck } from 'lucide-react'
import { downloadIcs, downloadPdf, followUpDate, operators } from '../engine'
import { colombiaTime } from '../time'

export type Draft = { full: string; short: string }

async function copy(text: string) {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      /* Try local HTTP fallback. */
    }
  }
  const area = document.createElement('textarea')
  area.value = text
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.append(area)
  try {
    area.select()
    if (!document.execCommand('copy')) throw new Error('copy')
  } finally {
    area.remove()
  }
}

export function Result({
  draft,
  edit,
  operator,
  openDocuments,
}: {
  draft: Draft
  edit: (draft: Draft) => void
  operator: string
  openDocuments: () => void
}) {
  const [tab, setTab] = useState<keyof Draft>('full')
  const [accepted, setAccepted] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [filing, setFiling] = useState('')
  const [busy, setBusy] = useState(false)
  const guide = operators.find((o) => o.name === operator) ?? operators[operators.length - 1]
  const today = colombiaTime().slice(0, 10)
  const validDate = filing >= '1900-01-01' && filing <= today && filing.length === 10
  const blocked = !accepted || busy
  async function run(action: () => Promise<void> | void, message: string) {
    if (blocked) return
    setBusy(true)
    try {
      await action()
      setFeedback(message)
    } catch {
      setFeedback(
        'No se pudo completar la acción. Revisa los permisos del navegador o prueba otro navegador.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <p className="hint">
        Edita cada versión por separado. El PDF utiliza la versión completa. Revisa los campos [COMPLETAR]
        antes de radicar.
      </p>
      <div className="tabs flex mt-5">
        {(['full', 'short'] as const).map((key) => (
          <button type="button" key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
            {key === 'full' ? 'Carta completa' : 'Mensaje para chat'}
          </button>
        ))}
      </div>
      <textarea
        key={tab}
        aria-label="Vista previa editable"
        className="preview"
        rows={12}
        value={draft[tab]}
        spellCheck={false}
        onDragStart={(e) => {
          if (!accepted) e.preventDefault()
        }}
        onCopy={(e) => {
          if (!accepted) e.preventDefault()
        }}
        onCut={(e) => {
          if (!accepted) e.preventDefault()
        }}
        onChange={(e) => {
          edit({ ...draft, [tab]: e.target.value })
          setAccepted(false)
          setFeedback('')
        }}
      />
      <div className="notice">
        <b>
          <ShieldCheck size={19} />
          No es asesoría jurídica
        </b>
        <label className="check">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
          Revisé los datos y asumo la responsabilidad de la información que voy a copiar o descargar.
        </label>
      </div>
      <div className="actions flex flex-wrap gap-3">
        <button
          className="primary"
          type="button"
          disabled={blocked || !draft.full.trim()}
          onClick={() => run(() => downloadPdf(draft.full), 'PDF generado. Revisa tus descargas.')}
        >
          <Download />
          Descargar PDF
        </button>
        <button
          className="secondary"
          type="button"
          disabled={blocked || !draft.full.trim()}
          onClick={() => run(() => copy(draft.full), 'Carta completa copiada.')}
        >
          <Copy />
          Copiar carta
        </button>
        <button
          className="secondary"
          type="button"
          disabled={blocked || !draft.short.trim()}
          onClick={() => run(() => copy(draft.short), 'Mensaje de chat copiado.')}
        >
          <Copy />
          Copiar para chat
        </button>
      </div>
      <p className="mt-2 font-bold text-blue-800" role="status">
        {feedback}
      </p>
      <hr />
      <h3>Cómo radicar ante {operator}</h3>
      <p className="hint">{guide.guide}</p>
      {guide.url && (
        <a className="link" href={guide.url} target="_blank" rel="noreferrer">
          Ver canal oficial <ExternalLink size={16} />
        </a>
      )}
      <button className="link" type="button" onClick={openDocuments}>
        <BookOpen />
        Leer contrato y procedimiento de PQR
      </button>
      <h3 className="mt-6">¿Ya radicaste la PQRS?</h3>
      <p className="hint">
        Programa un recordatorio inicial a 15 días hábiles de la radicación. La fecha es orientativa. Si el
        operador informa que necesita practicar pruebas, el plazo puede ampliarse.
      </p>
      <div className="fields items-end mt-3">
        <label className="field">
          Fecha de radicación
          <input
            type="date"
            value={filing}
            min="1900-01-01"
            max={today}
            onChange={(e) => setFiling(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="secondary"
          disabled={blocked || !validDate}
          onClick={() =>
            run(
              () => downloadIcs(filing),
              'Archivo de calendario generado. Ábrelo para añadir el recordatorio.',
            )
          }
        >
          <CalendarPlus />
          Descargar .ics
        </button>
      </div>
      {validDate && (
        <p className="hint">
          Seguimiento estimado para el {followUpDate(filing).split('-').reverse().join('/')} a las 9:00 a. m.
          en Colombia.
        </p>
      )}
    </>
  )
}
