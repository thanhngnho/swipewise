import catalog from '../../data/plans.json' with { type: 'json' }
export type Plan = (typeof catalog)[number]
export const plans = catalog
export const years = ['First-year', 'Upperclassman', 'Barnard']
export const weekdays = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]
export function groupFor(p: Plan) {
  return p.barnard ? 2 : p.first ? 0 : 1
}
export function planOptions(year: number) {
  return plans.filter((p) => groupFor(p) === year)
}
export const terms = ['Fall 2026', 'Spring 2027']
export const labels = {
  regular: 'Meal swipes',
  extra: 'Floating meals',
  rollover: 'Fall rollover',
  dollars: 'Dining Dollars',
  flex: 'Flex',
  points: 'Barnard points',
}
export type Key = keyof typeof labels
export type Wallet = Record<Key, number> // Store money as integer cents.
export type Entry = { date: string; kind: Key; amount: number; place: string }
export type Profile = {
  reset?: number
  year: number
  plan: string
  spring: boolean
  graduating: boolean
  start: string
  initial: Wallet
  reconciled?: { date: string; count: number; values: Wallet }
  logs: Entry[]
  weekday: number
  weekend: number
  skip: boolean
}
export const isMoney = (k: Key) =>
  k === 'dollars' || k === 'flex' || k === 'points'
export const money = (c: number) => '$' + (c / 100).toFixed(2)
export const units = (k: Key, v: number) =>
  k === 'points'
    ? (v / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' pts'
    : isMoney(k)
      ? money(v)
      : String(v)
export function keysFor(p: Plan, spring: boolean): Key[] {
  if (p.barnard) return p.meals ? ['regular', 'points'] : ['points']
  const keys: Key[] = ['regular']
  if (p.extra) keys.push('extra')
  if (spring && !p.weekly) keys.push('rollover')
  return [...keys, 'dollars', 'flex']
}
export function nyToday() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/New_York',
  }).format(new Date())
}
export const day = (iso: string) => new Date(iso + 'T12:00:00Z').getUTCDay()
export const add = (iso: string, n: number) =>
  new Date(Date.parse(iso + 'T12:00:00Z') + n * 86400000)
    .toISOString()
    .slice(0, 10)
export const fmt = (date: string) =>
  new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
export const weekStart = (date: string, reset = 0) =>
  add(date, -((day(date) - reset + 7) % 7))
export const winter = (d: string) => d >= '2026-12-26' && d <= '2027-01-18'
export const closed = (d: string) =>
  ['2026-11-26', '2026-12-24', '2026-12-25', '2027-01-01'].includes(d)
export const noService = (d: string, p: Plan) =>
  p.barnard
    ? d > '2026-12-23' && d < '2027-01-18'
    : closed(d) || (p.id === 'ez19' && winter(d))
export const breakDay = (d: string) =>
  (d >= '2027-03-15' && d <= '2027-03-19') ||
  (d >= '2026-11-25' && d <= '2026-11-29')
export const endDate = (spring: boolean, grad: boolean, barnard = false) =>
  barnard
    ? spring
      ? '2027-05-14'
      : '2026-12-23'
    : spring
      ? grad
        ? '2027-05-18'
        : '2027-05-14'
      : '2026-12-31'
export function opening(p: Plan): Wallet {
  return {
    regular: p.meals,
    extra: p.extra,
    rollover: 0,
    dollars: p.dollars * 100,
    flex: p.flex * 100,
    points: p.points * 100,
  }
}
export function wallet(profile: Profile, p: Plan, date: string) {
  const w = { ...(profile.reconciled?.values ?? profile.initial) }
  const start = p.weekly ? weekStart(date, profile.reset) : profile.start
  if (start > (profile.reconciled?.date ?? profile.start)) w.regular = p.meals
  for (const e of profile.logs.slice(profile.reconciled?.count ?? 0)) {
    if (e.date <= date && (e.kind !== 'regular' || e.date >= start))
      w[e.kind] -= e.amount
  }
  return w
}
export function windowFor(x: Profile, p: Plan, date: string) {
  const end = endDate(x.spring, x.graduating, p.barnard)
  const last =
    p.weekly && add(weekStart(date, x.reset), 6) < end
      ? add(weekStart(date, x.reset), 6)
      : end
  const today = x.logs
    .filter((e) => e.date === date && ['regular', 'rollover'].includes(e.kind))
    .reduce((sum, e) => sum + e.amount, 0)
  const dates: string[] = [],
    daily: number[] = []
  let active = 0
  for (let d = date; d <= last; d = add(d, 1)) {
    const skip = noService(d, p) || (x.skip && breakDay(d))
    const rate = [6, 0].includes(day(d)) ? x.weekend : x.weekday
    dates.push(d)
    daily.push(skip ? 0 : Math.max(0, rate - (d === date ? today : 0)))
    if (!skip) active++
  }
  return { last, dates, daily, active, end }
}
export type Result = { line: number[]; short: number; runs: number }
export type Input = { plan: string; swipes: number; daily: number[] }
// Standalone HTML and offline fallback use the same binomial model as NumPy.
export function localForecast({ swipes, daily }: Input): Result {
  let state = 116
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const runs = 2000
  const balances = new Int32Array(runs).fill(swipes),
    line = [swipes]
  for (const n of daily) {
    let sum = 0
    for (let j = 0; j < runs; j++) {
      for (let k = 0; k < 4; k++) if (random() < n / 4) balances[j]--
      sum += Math.max(0, balances[j])
    }
    line.push(Math.round((100 * sum) / runs) / 100)
  }
  return { runs, line, short: balances.filter((v) => v < 0).length }
}
