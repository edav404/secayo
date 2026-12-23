import { ExternalLink } from 'lucide-react'
import { compensationRules, compensationSource } from '../data/compensation'

export function Compensation() {
  return (
    <div className="compensation">
      <ul>
        {compensationRules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>
      <p>
        El tiempo que registras aquí no demuestra la causa ni garantiza un descuento: el operador debe
        verificarlo. No es asesoría jurídica.
      </p>
      <a className="link" href={compensationSource} target="_blank" rel="noreferrer">
        Resolución CRC 5050, artículo 2.1.11.1 y Anexo 2.1
        <ExternalLink size={16} aria-label="Se abre en otra pestaña" />
      </a>
    </div>
  )
}
