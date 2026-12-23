import { useEffect, useState } from 'react'
import { Activity, ArrowLeft, ArrowRight, Laptop, QrCode, Server, Wifi } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import type { Outage } from '../engine'
import { monthLabel, monthRows, recentMonths, type Interval } from '../summary'
import { colombiaTime, duration } from '../time'

const local = ['localhost:8787', '127.0.0.1:8787'].includes(location.host)
export const localMode = local ? 'admin' : location.port === '8788' ? 'guest' : 'public'
const repo = import.meta.env.VITE_REPOSITORY_URL as string | undefined
const statusText = {
  ok: 'Conectado',
  partial: 'Fallo parcial',
  micro: 'Microcorte',
  down: 'Interrupción observada',
  review: 'Router inaccesible',
  foreign: 'Red diferente',
  unknown: 'Sin datos',
}
const dateTime = (v: string) =>
  new Date(Date.parse(v) - 18000000)
    .toISOString()
    .slice(5, 19)
    .replace('T', ' · ')
    .replace(/(\d\d)-(\d\d)/, '$2/$1')
type Report = {
  intervals: Interval[]
  month?: string
  targets?: string[]
  enabled?: boolean
  failed?: boolean
  addresses?: string[]
}
type Props = { back: () => void; begin: (rows: Outage[]) => void }

async function api<T>(path: string, key = ''): Promise<T> {
  const response = await fetch('/api/' + path, {
    method: path === 'status' ? 'GET' : 'POST',
    headers: { 'X-PQRS': 'local', ...(key && { 'X-Pair': key }) },
    cache: 'no-store',
    redirect: 'error',
  })
  if (!response.ok) throw new Error('monitor')
  return response.json()
}

function Install() {
  return (
    <>
      <h1>Monitor de red</h1>
      <p>
        Registra interrupciones desde un equipo que permanezca encendido en casa. Cuando quieras reclamar,
        revisa los incidentes del mes y lleva el resumen al celular con un QR.
      </p>
      <h3>
        <Laptop />
        Windows 64 bits
      </h3>
      <p>
        Descarga el instalador o el ZIP portátil del proyecto. Abre PQRS Monitor en tu red de casa y
        selecciona «Activar medición». Deja el programa abierto.
      </p>
      {repo ? (
        <a className="link" href={repo + '/releases/latest'} target="_blank" rel="noreferrer">
          Ver descargas <ArrowRight />
        </a>
      ) : (
        <p>
          En la copia local del proyecto, usa el paquete de <code>artifacts/</code> o sigue{' '}
          <code>packaging/README.md</code> para compilarlo.
        </p>
      )}
      <h3>
        <Server />
        Ubuntu con Docker
      </h3>
      <p>
        Descarga <code>secayo-monitor-linux-amd64.tar.gz</code> en un servidor x86-64 de tu casa,
        extráelo y sigue el archivo LEEME. No tienes que compilar nada. Para abrir el panel desde otro equipo,
        usa el túnel SSH de la guía.
      </p>
      {repo && (
        <a className="link" href={repo + '/tree/HEAD/packaging'} target="_blank" rel="noreferrer">
          Guía de instalación <ArrowRight />
        </a>
      )}
      <h3>
        <Wifi />
        Con el monitor en marcha
      </h3>
      <p>
        Visita <code>http://localhost:8787</code> en el equipo de medición. El monitor guarda hasta 90 días de
        historial local. Las comprobaciones periódicas revelan tu IP pública a sus destinos. Nunca incluyen el
        formulario.
      </p>
      <p>Si el equipo está apagado o en otra red, esas horas no se suman al reclamo.</p>
    </>
  )
}

let guestReport: Promise<Report> | undefined
function redeem() {
  if (!guestReport) {
    const key = new URLSearchParams(location.hash.slice(1)).get('pair')
    history.replaceState(null, '', location.pathname)
    guestReport = key ? api<Report>('summary', key) : Promise.reject(new Error('expired'))
  }
  return guestReport
}

function Dashboard({ begin }: Pick<Props, 'begin'>) {
  const [report, setReport] = useState<Report>()
  const [warning, warn] = useState('')
  const [month, setMonth] = useState(colombiaTime().slice(0, 7))
  const [address, setAddress] = useState('')
  const [qr, setQR] = useState('')
  const [selected, select] = useState<Record<string, boolean>>({})
  const [busy, setBusy] = useState(false)
  const [limit, setLimit] = useState(20)
  const [showAll, setShowAll] = useState(false)
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    let alive = true
    async function load() {
      try {
        const result = await (local ? api<Report>('status') : redeem())
        if (!alive) return
        setReport(result)
        if (result.month) setMonth(result.month)
        setOffline(false)
      } catch {
        if (alive) setOffline(true)
      }
    }
    void load()
    const timer = local ? setInterval(load, 30000) : undefined
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [])
  useEffect(() => {
    if (!qr) return
    const timer = setTimeout(() => setQR(''), 119000)
    return () => clearTimeout(timer)
  }, [qr])
  const ip = address || report?.addresses?.[0]
  async function action(which: string) {
    warn('')
    setBusy(true)
    try {
      if (which === 'pair') {
        const result = await api<{ url: string }>('pair?' + new URLSearchParams({ month, address: ip! }))
        setQR(result.url)
      } else {
        await api(which)
        setReport(await api<Report>('status'))
      }
    } catch {
      warn('No se pudo completar la operación. Revisa que el programa esté abierto y el puerto disponible.')
    } finally {
      setBusy(false)
    }
  }
  const rows = monthRows(report?.intervals ?? [], month)
  const down = rows.filter((r) => r.status === 'down')
  const observed = down.reduce((sum, r) => sum + r.ms, 0)
  const known = rows
    .filter((r) => !['foreign', 'unknown', 'review'].includes(r.status))
    .reduce((sum, r) => sum + r.ms, 0)
  const total = rows.reduce((sum, r) => sum + r.ms, 0)
  const canPick = (row: Interval) => ['review', 'down', 'micro'].includes(row.status)
  const checked = (row: Interval) => selected[row.start] ?? row.status === 'down'
  const chosen = rows.filter((row) => canPick(row) && checked(row))
  const shown = rows.filter((r) => showAll || canPick(r)).reverse()
  const last = report?.intervals.at(-1)
  return (
    <>
      <h1>Monitor de red</h1>
      {offline && (
        <p role="alert">
          {local
            ? 'Sin comunicación con el monitor. Abre el programa para actualizar.'
            : 'Este QR venció o ya fue utilizado. Genera otro desde el equipo de casa.'}
        </p>
      )}
      {!report && !offline && <p role="status">Consultando el historial local…</p>}
      {report && (
        <>
          {local && (
            <>
              <p>
                <b>{report.enabled ? 'Medición activa' : 'Medición en pausa'}</b> ·{' '}
                {last && statusText[last.status]}
              </p>
              {report.failed && (
                <p role="alert">
                  No se guardó la última muestra. Comprueba el espacio disponible y el reloj del equipo.
                </p>
              )}
              <p>
                Actívala en casa. La primera red identificada con internet será la referencia. Cada 30
                segundos se consulta la puerta de enlace y estos destinos HTTPS, que verán tu IP pública.
              </p>
              <ul>
                {report.targets?.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => action(report.enabled ? 'pause' : 'start')}
              >
                <Activity />
                {report.enabled ? 'Pausar medición' : 'Activar medición'}
              </button>
              <hr />
              <label className="field">
                Mes del informe
                <select
                  value={month}
                  onChange={(e) => {
                    setMonth(e.target.value)
                    select({})
                    setQR('')
                    setLimit(20)
                  }}
                >
                  {/* oxlint-disable-next-line react/purity -- la lista de meses debe seguir la fecha actual */}
                  {recentMonths(Date.now()).map((m) => (
                    <option value={m} key={m}>
                      {monthLabel(m)}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <h3>Resumen de {monthLabel(month)}</h3>
          <dl className="stats">
            <div><dt>Interrupciones observadas</dt><dd>{down.length}</dd></div>
            <div><dt>Tiempo sin servicio observado</dt><dd>{duration(observed)}</dd></div>
            <div><dt>Periodo con medición</dt><dd>{total ? (known / total).toLocaleString('es-CO', { style: 'percent', maximumFractionDigits: 1 }) : '0 %'}</dd></div>
            <div><dt>Microcortes</dt><dd>{rows.filter((r) => r.status === 'micro').length}</dd></div>
            <div><dt>Incidentes por revisar</dt><dd>{rows.filter((r) => r.status === 'review').length}</dd></div>
          </dl>
          <p>
            Solo se suman fallos consecutivos con el router accesible en la red registrada. Si incluyes un
            microcorte o un incidente por revisar, aparecerá como declaración manual.
          </p>
          <label className="check">
            <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
            Ver también conexión, cambios de red y periodos sin datos
          </label>
          {!shown.length && <p>No hay incidentes en este periodo.</p>}
          {shown.slice(0, limit).map((row) => (
            <label key={row.start} className="check request">
              {canPick(row) && (
                <input
                  type="checkbox"
                  checked={checked(row)}
                  onChange={(e) => select({ ...selected, [row.start]: e.target.checked })}
                />
              )}
              <span>
                <strong>
                  {statusText[row.status]} · {duration(row.ms)}
                </strong>
                {dateTime(row.start)} a {dateTime(row.end)} (Colombia)
              </span>
            </label>
          ))}
          {shown.length > limit && (
            <button className="link" onClick={() => setLimit(limit + 20)}>
              Ver más intervalos
            </button>
          )}
          <div className="flex flex-wrap gap-3 mt-5">
            <button
              className="primary"
              disabled={!chosen.length}
              onClick={() =>
                begin(
                  chosen.map((r) => ({
                    start: r.start,
                    end: r.end,
                    source: r.status === 'down' ? 'observed' : 'manual',
                  })),
                )
              }
            >
              Preparar PQRS ({chosen.length})<ArrowRight />
            </button>
          </div>
          {local && (
            <>
              <hr />
              <h3>Pasar el mes al celular</h3>
              <p>
                El QR da acceso al historial de ese mes una vez durante 2 minutos. Vuelve a elegir los
                incidentes en el celular. Úsalo solo en una red privada de confianza. El tráfico local usa
                HTTP sin cifrar.
              </p>
              {ip ? (
                <>
                  <label className="field">
                    Dirección de red del equipo
                    <select
                      value={ip}
                      onChange={(e) => {
                        setAddress(e.target.value)
                        setQR('')
                      }}
                    >
                      {report.addresses?.map((a) => (
                        <option key={a}>{a}</option>
                      ))}
                    </select>
                  </label>
                  <button className="secondary mt-4" disabled={busy} onClick={() => action('pair')}>
                    <QrCode />
                    Generar QR temporal
                  </button>
                  {qr && (
                    <div className="mt-4">
                      <QRCodeSVG
                        value={qr}
                        size={220}
                        marginSize={4}
                        title="QR de acceso al resumen mensual"
                      />
                    </div>
                  )}
                </>
              ) : (
                <p>Conecta este equipo a una red doméstica IPv4 para generar el QR.</p>
              )}
            </>
          )}
          {warning && <p role="alert">{warning}</p>}
        </>
      )}
    </>
  )
}
export function Monitor({ back, begin }: Props) {
  return (
    <section className="panel following body monitor">
      <button className="link" onClick={back}>
        <ArrowLeft />
        Volver a la PQRS
      </button>
      {localMode === 'public' ? <Install /> : <Dashboard begin={begin} />}
    </section>
  )
}
