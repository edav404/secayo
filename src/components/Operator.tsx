import { Building2, Check } from 'lucide-react'
import { operators } from '../engine'

function Wordmark({ name }: { name: string }) {
  switch (name.toLowerCase()) {
    case 'tigo':
      return (
        <span className="tigo">
          tigo
          <svg viewBox="0 0 40 9" aria-hidden="true">
            <path d="M1 1Q18 9 38 0Q24 15 1 1" fill="currentColor" />
          </svg>
        </span>
      )
    case 'claro':
      return (
        <span className="claro">
          Claro
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M2 8V0m5 11 9-9m-5 15h9" stroke="currentColor" strokeWidth="3.3" />
          </svg>
        </span>
      )
    case 'movistar':
      return (
        <span className="movistar">
          <svg viewBox="0 0 59 46" aria-hidden="true">
            <path
              fill="currentColor"
              d="M1 30C1 18 6 4 13 4c9 0 10 15 16 15C36 19 37 1 48 1c8 0 11 10 10 21-.5 8-4 16-8 16-7 0-3-16-9-16-7 0-7 23-17 23C13 45 17 21 10 21c-5 0-2 17-6 17-2 0-3-4-3-8Z"
            />
          </svg>
          movistar
        </span>
      )
    case 'etb':
      return <span className="etb">etb</span>
    case 'somos':
      return <span className="somos">somos</span>
    default:
      return (
        <span className="other">
          <Building2 size={22} />
          Otro
        </span>
      )
  }
}

type Props = {
  value: string
  onSelect: (value: string) => void
  other: string
  setOther: (value: string) => void
}

export function Operator({ value, onSelect, other, setOther }: Props) {
  return (
    <>
      <div
        className="operators grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4"
        role="radiogroup"
        aria-label="Operador de internet"
      >
        {operators.map(({ name }) => (
          <label className="operator" key={name}>
            <input
              type="radio"
              name="operator"
              className="sr-only"
              checked={value === name}
              aria-label={name}
              onChange={() => onSelect(name)}
            />
            <Wordmark name={name} />
            {value === name && (
              <span className="tick">
                <Check size={14} strokeWidth={3} />
              </span>
            )}
          </label>
        ))}
      </div>
      {value === 'Otro' && (
        <label className="field mt-5">
          Nombre del operador
          <input
            required
            maxLength={80}
            value={other}
            onChange={(e) => setOther(e.target.value)}
            placeholder="Escribe el nombre de la empresa"
          />
        </label>
      )}
    </>
  )
}
