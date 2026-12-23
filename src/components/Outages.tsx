import { useEffect, useState } from 'react'
import { Clock3, Plus, Trash2 } from 'lucide-react'
import { Compensation } from './Compensation'
import type { Claim, Outage } from '../engine'
import { colombiaTime, duration, iso } from '../time'

export const emptyRow = (): Outage => ({ start: '', end: null, source: 'manual' })

export function Outages({ claim, update }: { claim: Claim; update: (values: Partial<Claim>) => void }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000)
    return () => clearInterval(timer)
  }, [])
  const rows = claim.outages
  const change = (index: number, patch: Partial<Outage>) =>
    update({ outages: rows.map((r, i) => (i === index ? { ...r, ...patch, source: 'manual' } : r)) })
  const today = colombiaTime(now)
  return (
    <>
      <p className="hint">
        Usa la hora de Colombia. Si la falla continúa, el tiempo se actualiza automáticamente.
      </p>
      {rows.map(({ start, end, source }, index) => {
        const elapsed = (end === null ? now : Date.parse(end)) - Date.parse(start)
        return (
          <fieldset className="event" key={index}>
            <legend>
              Caída {index + 1} · {source === 'observed' ? 'Medida por el monitor' : 'Registro manual'}
            </legend>
            <div className="fields">
              <label className="field">
                Inicio
                <input
                  aria-label={'Inicio ' + (index + 1)}
                  type="datetime-local"
                  required
                  max={today}
                  value={start ? colombiaTime(Date.parse(start)) : ''}
                  onChange={(e) => change(index, { start: e.target.value ? iso(e.target.value) : '' })}
                />
              </label>
              <label className="field">
                Fin
                <input
                  aria-label={'Fin ' + (index + 1)}
                  type="datetime-local"
                  disabled={end === null}
                  required
                  max={today}
                  value={end ? colombiaTime(Date.parse(end)) : ''}
                  onChange={(e) => change(index, { end: e.target.value ? iso(e.target.value) : '' })}
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-3 items-center mt-3">
              <label className="check">
                <input
                  type="checkbox"
                  checked={end === null}
                  onChange={(e) => change(index, { end: e.target.checked ? null : '' })}
                />
                Sigue caído
              </label>
              {elapsed > 0 && (
                <span className="time">
                  <Clock3 size={16} />
                  {duration(elapsed)}
                </span>
              )}
              {rows.length > 1 && (
                <button
                  type="button"
                  className="link ml-auto"
                  aria-label={'Quitar caída ' + (index + 1)}
                  onClick={() => update({ outages: rows.filter((_, i) => i !== index) })}
                >
                  <Trash2 size={18} />
                  Quitar
                </button>
              )}
            </div>
            {source === 'observed' && (
              <p className="hint">
                Las fechas se muestran al minuto. La carta conserva los segundos medidos. Si editas las
                fechas, el registro pasará a ser manual.
              </p>
            )}
          </fieldset>
        )
      })}
      <button className="link" type="button" onClick={() => update({ outages: [...rows, emptyRow()] })}>
        <Plus size={18} />
        Agregar otra caída
      </button>
      <details className="optional">
        <summary>¿Cuándo aplica la compensación?</summary>
        <Compensation />
      </details>
      <details className="optional">
        <summary>Afectación, ticket previo y descripción (opcional)</summary>
        <div className="fields">
          <label className="field">
            ¿Cómo te afectó?
            <input
              maxLength={250}
              placeholder="Ej. No pude trabajar"
              value={claim.impact}
              onChange={(e) => update({ impact: e.target.value })}
            />
          </label>
          <label className="field">
            Ticket previo
            <input maxLength={80} value={claim.ticket} onChange={(e) => update({ ticket: e.target.value })} />
          </label>
        </div>
        <label className="field mt-4">
          Descripción de la falla
          <textarea
            rows={3}
            maxLength={2500}
            value={claim.description}
            onChange={(e) => update({ description: e.target.value })}
          />
        </label>
      </details>
    </>
  )
}
