import { useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  fmt,
  localForecast,
  windowFor,
  type Plan,
  type Profile,
  type Result,
  type Wallet,
} from './model'

export function Forecast({
  profile: x,
  plan,
  date,
  w,
  save,
}: {
  profile: Profile
  plan: Plan
  date: string
  w: Wallet
  save: (p: Profile) => void
}) {
  const { last, dates, daily, active } = useMemo(
    () => windowFor(x, plan, date),
    [x, plan, date],
  )
  const swipes = w.regular + w.rollover
  const [sim, setSim] = useState<Result>()
  const [fallback, setFallback] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const input = { plan: plan.id, swipes, daily }
    setSim(undefined)
    const timer = setTimeout(async () => {
      if (
        location.protocol === 'file:' ||
        document.documentElement.hasAttribute('data-static')
      )
        return setSim(localForecast(input))
      try {
        const res = await fetch('/api/forecast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
          signal: controller.signal,
        })
        if (!res.ok) throw Error()
        const data = await res.json()
        if (!controller.signal.aborted) {
          setSim(data)
          setFallback(false)
        }
      } catch {
        if (!controller.signal.aborted) {
          setFallback(true)
          setSim(localForecast(input))
        }
      }
    }, 110)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [plan.id, swipes, daily])
  const risk = sim ? (sim.short / sim.runs) * 100 : 0
  const gap = daily.reduce((a, b) => a + b, 0) - swipes
  const data = sim?.line.map((n, i) => ({
    date: i ? fmt(dates[i - 1]) : 'Start',
    swipes: n,
  }))
  return (
    <section className="panel forecast">
      <div className="row">
        <h3>Will I have enough?</h3>
        <span className="muted">Through {fmt(last)}</span>
      </div>
      <p className="insight">
        {!active
          ? 'No dining days in this window.'
          : gap > 0
            ? 'You may need ' +
              Math.ceil(gap) +
              ' more ' +
              (gap <= 1 ? 'swipe' : 'swipes') +
              ' at this pace.'
            : gap === 0
              ? 'Your usual pace uses up the last swipe.'
              : 'About ' +
                Number((-gap).toFixed(1)) +
                ' left at your usual pace.'}
      </p>
      <div
        className="chart"
        aria-label="Average number of swipes remaining at the end of each day"
      >
        {data && (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 10, left: 0, right: 20, bottom: 0 }}
            >
              <CartesianGrid
                vertical={false}
                strokeDasharray="4 5"
                stroke="#d4dde6"
              />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={9}
                minTickGap={32}
                interval="preserveStartEnd"
              />
              <YAxis
                width={34}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                domain={[0, Math.max(1, swipes)]}
              />
              <Tooltip
                formatter={(n) => [String(n), 'Avg. left']}
                contentStyle={{ borderRadius: 12 }}
              />
              <Area
                dataKey="swipes"
                type="linear"
                stroke="#205293"
                fill="#acd7fb"
                fillOpacity={0.5}
                strokeWidth={2.5}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
      <div className="risk">
        <b>
          {!sim
            ? '…'
            : risk > 0 && risk < 1
              ? '<1%'
              : risk > 99 && risk < 100
                ? '>99%'
                : Math.round(risk) + '%'}
        </b>{' '}
        chance you’ll need more swipes by {fmt(last)}
      </div>
      <div className="sliders">
        {(['weekday', 'weekend'] as const).map((k) => (
          <label key={k}>
            <span className="row">
              {k === 'weekday' ? 'Weekday' : 'Weekend'} swipes / day{' '}
              <b>{x[k]}</b>
            </span>
            <input
              type="range"
              min="0"
              max="4"
              step=".25"
              value={x[k]}
              onChange={(e) => save({ ...x, [k]: Number(e.target.value) })}
            />
          </label>
        ))}
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={x.skip}
          onChange={(e) => save({ ...x, skip: e.target.checked })}
        />
        {x.spring
          ? 'Away for spring break (Mar 15–19)'
          : 'Away for Thanksgiving (Nov 25–29)'}
      </label>
      <details>
        <summary>How we got this estimate</summary>
        <p>
          We try 2,000 versions of the days ahead. Each day has four possible
          swipes, with the odds set by your sliders. Today’s logged regular and
          rollover swipes reduce today’s expected use.
        </p>
        <p>
          The headline uses your average pace. The chart averages remaining
          balances, stopping each at zero. Risk counts trials where demand
          exceeds the balance, even by one.{' '}
          {plan.barnard
            ? 'Barnard points are separate from this estimate.'
            : 'We include fall rollover when entered and leave floating meals aside.'}
        </p>
        <p>
          Check your actual balance before you swipe. This estimate can’t see
          purchases you haven’t logged.
        </p>
      </details>
      {fallback && (
        <small>
          The server didn’t respond. This estimate ran in your browser.
        </small>
      )}
    </section>
  )
}
