import { Building2, Check } from 'lucide-react'
import { operators } from '../engine'

function Logo({ name, logo }: { name: string; logo?: string }) {
  if (logo) return <img className={'logo ' + name.toLowerCase()} src={'./operators/' + logo} alt="" />
  return (
    <span className="other">
      <Building2 size={22} />
      {name}
    </span>
  )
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
        {operators.map(({ name, logo }) => (
          <label className="operator" key={name}>
            <input
              type="radio"
              name="operator"
              className="sr-only"
              checked={value === name}
              aria-label={name}
              onChange={() => onSelect(name)}
            />
            <Logo name={name} logo={logo} />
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
