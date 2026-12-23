import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CircleHelp,
  FileText,
  LockKeyhole,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  documentTypes,
  generateClaim,
  requests,
  withOutages,
  type Claim,
  type DocumentType,
  type Outage,
} from './engine'
import { validateOutages } from './time'
import { Operator } from './components/Operator'
import { Outages, emptyRow } from './components/Outages'
import { Result, type Draft } from './components/Result'
import { Documents } from './components/Documents'
import { Monitor, localMode } from './components/Monitor'

const initial = (): Claim => ({
  operator: '',
  outages: [emptyRow()],
  requests: [...requests],
  impact: '',
  description: '',
  ticket: '',
  name: '',
  documentType: 'CC',
  document: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  contract: '',
})
const headings = [
  '¿Cuál es tu operador?',
  '¿Cuándo falló tu internet?',
  '¿Qué quieres solicitar?',
  'Datos del titular',
  'Revisa tu PQRS',
]
const labels = ['Operador', 'Falla', 'Solicitudes', 'Tus datos', 'Resultado']
const demandLabels = [
  'Restablecimiento del servicio',
  'Compensación en la factura',
  'Constancia de radicación y CUN',
  'Constancia del incumplimiento',
]
const fields = [
  ['name', 'Nombre completo'],
  ['document', 'Número de documento'],
  ['email', 'Correo de notificación'],
  ['phone', 'Teléfono'],
  ['city', 'Municipio'],
  ['address', 'Dirección del servicio'],
  ['contract', 'Contrato o cuenta (opcional)'],
] as const

export default function App() {
  const [step, setStep] = useState(0)
  const [claim, setClaim] = useState(initial)
  const [other, setOther] = useState('')
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [edited, setEdited] = useState(false)
  const [view, setView] = useState<'claim' | 'monitor' | 'documents'>(
    localMode === 'public' ? 'claim' : 'monitor',
  )
  const monitor = view === 'monitor'
  const help = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const operator = claim.operator === 'Otro' ? other.trim() : claim.operator

  useEffect(() => {
    window.scrollTo(0, 0)
    if (step || view !== 'claim') title.current?.focus({ preventScroll: true })
  }, [step, view])

  function update(values: Partial<Claim>) {
    setClaim((current) => ({
      ...(values.outages ? withOutages(current, values.outages) : current),
      ...values,
    }))
    setError('')
    setDraft(null)
  }
  function enter(index: number) {
    if (
      edited &&
      step === 4 &&
      index !== 4 &&
      !window.confirm(
        'Si cambias los datos se reemplazarán tus ediciones de la carta y del chat. ¿Quieres volver?',
      )
    )
      return
    setStep(index)
    setEdited(false)
    setError('')
  }
  function startFrom(rows: Outage[]) {
    if (
      (draft || claim.outages.some((o) => o.start)) &&
      !window.confirm('¿Reemplazar el borrador actual por estas interrupciones?')
    )
      return
    update({ outages: rows })
    setView('claim')
    setEdited(false)
    setStep(0)
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    if (step === 4) return
    if (!operator) return setError('Elige o escribe el nombre del operador.')
    if (step >= 1) {
      const error = validateOutages(claim.outages, Date.now())
      if (error) return setError(error)
    }
    if (step === 2 && !claim.requests.length) return setError('Elige al menos una solicitud.')
    if (step === 3) {
      if (fields.some(([key]) => key !== 'contract' && !claim[key].trim()))
        return setError('Completa los datos obligatorios del titular.')
      if (!draft) setDraft(generateClaim({ ...claim, operator }, new Date()))
    }
    enter(step + 1)
  }
  return (
    <>
      <header>
        <div className="bar flex justify-between items-center mx-auto">
          <button
            className="wordmark"
            type="button"
            onClick={() => {
              setView('claim')
              enter(0)
            }}
            aria-label="SeCayó, inicio"
          >
            <img src="./mark.svg" alt="" />
            Se<span>Cayó</span>
          </button>
          <nav className="flex items-center">
            <button onClick={() => setView(monitor ? 'claim' : 'monitor')}>
              {monitor ? <FileText /> : <Activity />}
              {monitor ? (
                'Mi PQRS'
              ) : (
                <>
                  Monitor<span className="hidden sm:inline">&nbsp;de red</span>
                </>
              )}
            </button>
            <button
              onClick={() => setView('documents')}
              aria-label="Documentos"
              aria-current={view === 'documents' ? 'page' : undefined}
            >
              <BookOpen />
              <span className="hidden sm:inline">Documentos</span>
            </button>
            <button onClick={() => help.current?.showModal()} aria-label="Ayuda">
              <CircleHelp />
              <span className="hidden sm:inline">Ayuda</span>
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto">
        {monitor ? (
          <Monitor back={() => setView('claim')} begin={startFrom} />
        ) : view === 'documents' ? (
          <Documents back={() => setView('claim')} operator={operator} />
        ) : (
          <>
            {step === 0 && (
              <section className="hero">
                <div>
                  <h1>¿Se cayó tu internet?</h1>
                  <p>
                    Prepara gratis una PQRS para tu operador de internet hogar en Colombia en menos de 2
                    minutos.
                  </p>
                </div>
                <img src="./router.svg" alt="" />
              </section>
            )}
            <form className={'panel ' + (step ? 'following' : '')} autoComplete="off" onSubmit={submit}>
              <ol className="steps" aria-label="Progreso">
                {labels.map((label, i) => (
                  <li
                    key={label}
                    aria-current={step === i ? 'step' : undefined}
                    className={i <= step ? 'active' : ''}
                  >
                    <span>{i + 1}</span>
                    <span>{label}</span>
                  </li>
                ))}
              </ol>
              <div className="body">
                <div className="flex justify-between gap-2 items-center">
                  <h2 tabIndex={-1} ref={title}>
                    {headings[step]}
                  </h2>
                  <span className="step-count">Paso {step + 1} de 5</span>
                </div>
                {step === 0 && (
                  <>
                    {claim.outages.some((o) => o.source === 'observed') && (
                      <p className="hint">
                        Trajiste {claim.outages.length} registro(s) del monitor. Puedes revisarlos en el
                        siguiente paso.
                      </p>
                    )}
                    <Operator
                      value={claim.operator}
                      onSelect={(operator) => update({ operator })}
                      other={other}
                      setOther={(v) => {
                        setOther(v)
                        update({})
                      }}
                    />
                    <button className="link mt-3" type="button" onClick={() => setView('documents')}>
                      <BookOpen />
                      Leer los documentos de mi operador
                    </button>
                  </>
                )}
                {step === 1 && <Outages claim={claim} update={update} />}
                {step === 2 && (
                  <>
                    <p className="hint">Deja marcadas solo las solicitudes que correspondan a tu caso.</p>
                    {requests.map((request, i) => (
                      <label className="check request" key={request}>
                        <input
                          type="checkbox"
                          checked={claim.requests.includes(request)}
                          onChange={(e) =>
                            update({
                              requests: requests.filter((r) =>
                                r === request ? e.target.checked : claim.requests.includes(r),
                              ),
                            })
                          }
                        />
                        <span>
                          <strong>{demandLabels[i]}</strong>
                          {request}
                        </span>
                      </label>
                    ))}
                  </>
                )}
                {step === 3 && (
                  <>
                    <p className="hint">
                      Tus datos se usan solo en esta pestaña. Si no sabes el número de contrato, verás
                      [COMPLETAR] en la carta.
                    </p>
                    <div className="fields mt-5">
                      {fields.map(([key, label]) => (
                        <Fragment key={key}>
                          {key === 'document' && (
                            <label className="field">
                              Tipo de documento
                              <select
                                value={claim.documentType}
                                onChange={(e) => update({ documentType: e.target.value as DocumentType })}
                              >
                                {documentTypes.map((type) => (
                                  <option key={type}>{type}</option>
                                ))}
                              </select>
                            </label>
                          )}
                          <label className="field">
                            {label}
                            <input
                              required={key !== 'contract'}
                              maxLength={160}
                              type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'}
                              value={claim[key]}
                              onChange={(e) => update({ [key]: e.target.value })}
                            />
                          </label>
                        </Fragment>
                      ))}
                    </div>
                  </>
                )}
                {step === 4 && draft && (
                  <Result
                    draft={draft}
                    edit={(next) => {
                      setDraft(next)
                      setEdited(true)
                    }}
                    operator={operator}
                    openDocuments={() => setView('documents')}
                  />
                )}
                {error && <p role="alert">{error}</p>}
                <div className="bottom flex justify-between items-center gap-3">
                  {step === 0 ? (
                    <p className="privacy">
                      <LockKeyhole />
                      Tus datos se quedan en tu navegador
                    </p>
                  ) : (
                    <button className="link" type="button" onClick={() => enter(step - 1)}>
                      <ArrowLeft />
                      Atrás
                    </button>
                  )}
                  {step < 4 ? (
                    <button className="primary" type="submit" disabled={!step && !operator}>
                      {step === 3 ? 'Generar PQRS' : 'Continuar'}
                      <ArrowRight />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => {
                        if (window.confirm('¿Empezar de nuevo? Se perderá el borrador actual.')) {
                          setClaim(initial())
                          setOther('')
                          setDraft(null)
                          setStep(0)
                          setEdited(false)
                        }
                      }}
                    >
                      Nueva PQRS
                    </button>
                  )}
                </div>
              </div>
            </form>
          </>
        )}
        <footer>
          <ShieldCheck size={17} />
          Herramienta independiente · No es asesoría jurídica
        </footer>
      </main>
      <dialog ref={help} aria-labelledby="help">
        <button aria-label="Cerrar ayuda" className="close" onClick={() => help.current?.close()}>
          <X />
        </button>
        <h2 id="help">¿Cómo funciona?</h2>
        <h3>Prepara tu reclamo</h3>
        <p>
          Una PQRS es una petición, queja, reclamo o sugerencia. Elige tu operador, registra las caídas y
          revisa lo que vas a pedir. Puedes hacerlo sin instalar nada.
        </p>
        <h3>Radícalo tú mismo</h3>
        <p>
          Revisa la carta, cópiala o descarga el PDF. Usa la guía del último paso para enviarla al operador.
          Guarda el comprobante y el código único numérico (CUN) si te lo asignan.
        </p>
        <h3>Registra futuras caídas</h3>
        <p>
          El monitor opcional mide la conexión desde un equipo en casa. Los registros ayudan a describir lo
          ocurrido, pero no prueban por sí solos la responsabilidad del operador.
        </p>
        <button className="primary mt-5" onClick={() => help.current?.close()}>
          Entendido
        </button>
      </dialog>
    </>
  )
}
