import { ArrowLeft, ExternalLink } from 'lucide-react'
import { Compensation } from './Compensation'
import { commonDocuments, documentsReviewed, operators, type OfficialDocument } from '../data/operators'

function List({ items }: { items: OfficialDocument[] }) {
  return (
    <ul>
      {items.map(({ title, about, url }) => (
        <li key={url}>
          <a className="link" href={url} target="_blank" rel="noreferrer">
            {title}
            {url.endsWith('.pdf') && ' (PDF)'}
            <ExternalLink size={16} aria-label="Se abre en otra pestaña" />
          </a>
          <p>{about}</p>
        </li>
      ))}
    </ul>
  )
}

export function Documents({ back, operator }: { back: () => void; operator: string }) {
  return (
    <section className="panel following body documents">
      <button className="link" type="button" onClick={back}>
        <ArrowLeft />
        Volver a la PQRS
      </button>
      <h1>Documentos de tu operador</h1>
      <p>
        Lee en la fuente oficial cómo reclamar, qué dice tu contrato y qué te corresponde si falla el
        servicio. Elige tu compañía.
      </p>
      {operators.map(
        ({ name, logo, documents, note }) =>
          documents && (
            <details key={name} open={name === operator}>
              <summary>
                <img className={'logo ' + name.toLowerCase()} src={'./operators/' + logo} alt={name} />
                <span>{documents.length} documentos</span>
              </summary>
              {note && <p className="note">{note}</p>}
              <List items={documents} />
            </details>
          ),
      )}
      <h2>¿Cuándo aplica la compensación?</h2>
      <Compensation />
      <h2>Para cualquier operador</h2>
      <List items={commonDocuments} />
      <p>
        Enlaces revisados el {documentsReviewed}. Los publica cada entidad y pueden cambiar. El contrato que
        vale es el que firmaste: si no lo tienes, pídele una copia a tu operador.
      </p>
      <p>
        Los nombres y logos son marcas de sus titulares y solo identifican a cada operador. SeCayó es
        independiente: no está afiliada a ellos ni cuenta con su respaldo.
      </p>
    </section>
  )
}
