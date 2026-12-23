const DAY = 86_400_000
const iso = (date: Date): string => date.toISOString().slice(0, 10)
const addDays = (date: Date, days: number): Date => new Date(date.getTime() + days * DAY)
const monday = (date: Date): Date => addDays(date, (8 - date.getUTCDay()) % 7)

function easter(year: number): Date {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const value = h + l - 7 * m + 114
  return new Date(Date.UTC(year, Math.floor(value / 31) - 1, (value % 31) + 1))
}

export function colombianHolidays(year: number): Set<string> {
  const fixed = [
    [1, 1],
    [5, 1],
    [7, 20],
    [8, 7],
    [12, 8],
    [12, 25],
  ]
  const movable = [
    [1, 6],
    [3, 19],
    [6, 29],
    [8, 15],
    [10, 12],
    [11, 1],
    [11, 11],
  ]
  // Ley 2578 de 2026, art. 6; traslado según criterio oficial PCSJC26-26.
  if (year >= 2026) movable.push([7, 9])
  const holidays = new Set<string>()
  for (const [month = 1, day = 1] of fixed) holidays.add(iso(new Date(Date.UTC(year, month - 1, day))))
  for (const [month = 1, day = 1] of movable)
    holidays.add(iso(monday(new Date(Date.UTC(year, month - 1, day)))))
  const sunday = easter(year)
  for (const offset of [-3, -2]) holidays.add(iso(addDays(sunday, offset)))
  for (const offset of [39, 60, 68]) holidays.add(iso(monday(addDays(sunday, offset))))
  return holidays
}

export function parseFilingDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('La fecha debe tener formato YYYY-MM-DD.')
  const date = new Date(`${value}T00:00:00Z`)
  if (
    !Number.isFinite(date.getTime()) ||
    iso(date) !== value ||
    date.getUTCFullYear() < 1900 ||
    date.getUTCFullYear() > 9998
  ) {
    throw new Error('La fecha de radicación no es válida.')
  }
  return date
}

export function followUpDate(filingDate: string): string {
  let current = parseFilingDate(filingDate)
  let count = 0
  const calendars = new Map<number, Set<string>>()
  while (count < 15) {
    current = addDays(current, 1)
    const year = current.getUTCFullYear()
    let holidays = calendars.get(year)
    if (!holidays) {
      holidays = colombianHolidays(year)
      calendars.set(year, holidays)
    }
    if (current.getUTCDay() !== 0 && current.getUTCDay() !== 6 && !holidays.has(iso(current))) count++
  }
  return iso(current)
}
