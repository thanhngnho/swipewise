import { useState } from 'react'
import { Campus } from './Campus'
import {
  endDate,
  fmt,
  isMoney,
  labels,
  opening,
  plans,
  keysFor,
  planOptions,
  weekdays,
  terms,
  years,
  type Plan,
  type Profile,
  type Key,
  type Wallet,
} from './model'

export function Amounts({
  values,
  plan,
  spring,
}: {
  values: Wallet
  plan: Plan
  spring: boolean
}) {
  const fields = keysFor(plan, spring)
  return (
    <div className="fields">
      {fields.map((k) => (
        <label key={k}>
          {k === 'regular' && plan.weekly
            ? 'Swipes left this week'
            : k === 'extra' && !plan.first
              ? 'Complimentary meals'
              : labels[k]}
          <div className="amount">
            {isMoney(k) && k !== 'points' && <span>$</span>}
            <input
              name={k}
              required
              type="number"
              inputMode={isMoney(k) ? 'decimal' : 'numeric'}
              min={0}
              max={
                isMoney(k)
                  ? 99999
                  : k === 'rollover'
                    ? 500
                    : k === 'regular'
                      ? plan.barnard && !plan.weekly
                        ? 1000
                        : plan.meals
                      : plan.extra
              }
              step={isMoney(k) ? '.01' : '1'}
              defaultValue={
                isMoney(k) ? (values[k] / 100).toFixed(2) : values[k]
              }
            />
          </div>
        </label>
      ))}
      {spring && !plan.weekly && !plan.barnard && (
        <small className="wide">
          Only count unused fall swipes here. They unlock after your spring
          swipes run out.
        </small>
      )}
    </div>
  )
}

export function amountsFrom(form: HTMLFormElement): Wallet {
  const data = new FormData(form)
  const values: Wallet = {
    regular: 0,
    extra: 0,
    dollars: 0,
    flex: 0,
    points: 0,
    rollover: 0,
  }
  for (const key of Object.keys(values) as Key[])
    values[key] = Math.round(Number(data.get(key)) * (isMoney(key) ? 100 : 1))
  return values
}

function Choices({
  items,
  onSelect,
}: {
  items: Plan[]
  onSelect: (p: Plan) => void
}) {
  return (
    <div className="plans">
      {items.map((p) => (
        <button key={p.id} onClick={() => onSelect(p)}>
          <div>
            <strong>{p.name}</strong>
            <small>
              {p.barnard ? (
                p.points + ' points per term'
              ) : (
                <>
                  {p.extra
                    ? p.extra + (p.first ? ' floating · ' : ' extra · ')
                    : ''}
                  ${p.dollars} Dining Dollars · ${p.flex} Flex
                </>
              )}
            </small>
          </div>
          {p.meals ? (
            <span>
              {p.meals}
              <small>/{p.weekly ? 'week' : 'term'}</small>
            </span>
          ) : (
            <span>
              <small>Points only</small>
            </span>
          )}
          <span className="arrow">→</span>
        </button>
      ))}
    </div>
  )
}

export function Setup({
  today,
  save,
  cancel,
}: {
  today: string
  save: (x: Profile) => void
  cancel?: () => void
}) {
  const [year, setYear] = useState(-1)
  const [plan, select] = useState<Plan>()
  const [spring, setSpring] = useState(
    today >= '2026-12-23' || today < '2026-09-02',
  )
  const [grad, setGrad] = useState(false)
  const [transfer, setTransfer] = useState(false)
  const first = year === 0,
    bc = year === 2
  const step = plan ? 3 : year === -1 ? 1 : 2
  const max = endDate(spring, grad, bc)
  const min = bc
    ? spring
      ? '2027-01-18'
      : '2026-09-01'
    : spring
      ? plan?.id === 'ez19'
        ? '2027-01-19'
        : '2027-01-02'
      : first || transfer
        ? '2026-09-02'
        : '2026-09-04'
  const defaultDate =
    today >= min && today <= max ? today : spring ? '2027-01-19' : min
  return (
    <main className={'setup s' + step}>
      <section className="cover">
        <div>
          <div className="tag">Columbia &amp; Barnard · 2026–27</div>
          <h1>
            How many
            <br />
            swipes <em>left?</em>
          </h1>
          <p>
            From breakfast at Hewitt to late nights at JJ’s, see how far your
            meal plan will take you.
          </p>
        </div>
        <Campus />
      </section>
      <section className="sheet" key={step}>
        <div className="row topline">
          {step > 1 ? (
            <button
              className="link"
              onClick={() => {
                if (plan) select(undefined)
                else {
                  setYear(-1)
                  setGrad(false)
                  setTransfer(false)
                }
              }}
            >
              ← Back
            </button>
          ) : cancel ? (
            <button className="link" onClick={cancel}>
              ← My tracker
            </button>
          ) : (
            <span>Getting started</span>
          )}
          <span className="steps" aria-label={'Step ' + step + ' of 3'}>
            {[1, 2, 3].map((i) => (
              <i className={step >= i ? 'on' : ''} key={i} />
            ))}
          </span>
        </div>
        {step === 1 ? (
          <>
            <h2>Which one are you?</h2>
            <p>Pick your group to see your dining plans.</p>
            <div className="yearGrid">
              {years.map((y, i) => (
                <button key={y} onClick={() => setYear(i)}>
                  <span className="ordinal" aria-hidden="true">
                    {['1', '2–4', 'B'][i]}
                  </span>
                  <span>
                    <strong>{y}</strong>
                    <small>
                      {
                        [
                          'Columbia College or SEAS',
                          'Sophomore, junior or senior · GS too',
                          'All years at Barnard College',
                        ][i]
                      }
                    </small>
                  </span>
                  <span className="arrow">→</span>
                </button>
              ))}
            </div>
          </>
        ) : !plan ? (
          <>
            <h2>Which plan are you on?</h2>
            <p>
              {bc
                ? 'Choose your current Barnard plan. Flex here is a plan name. The spending balance is in Barnard points.'
                : first
                  ? 'All three reset on Sunday. You get 15 floating meals each term.'
                  : 'Check whether your swipes are weekly or for the whole term.'}
            </p>
            <Choices items={planOptions(year)} onSelect={select} />
            {year === 1 && (
              <details>
                <summary>Already on a first-year plan?</summary>
                <small>
                  For returning students who arranged one with Dining.
                </small>
                <Choices
                  items={plans.filter((p) => p.first)}
                  onSelect={select}
                />
              </details>
            )}
            <small>
              {bc
                ? 'Residential first-years use Platinum. Eligibility depends on housing and class year. Standard and kosher plans use the same amounts.'
                : 'Dollar amounts are per term.'}{' '}
              <a
                href={
                  bc
                    ? 'https://barnard.edu/bursar/meal-plan-faq'
                    : 'https://dining.columbia.edu/news/how-use-your-dining-plan'
                }
                target="_blank"
                rel="noreferrer"
              >
                Check your plan
              </a>
            </small>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const data = new FormData(e.currentTarget)
              save({
                year,
                plan: plan.id,
                spring,
                graduating: grad,
                reset: Number(data.get('reset') || 0),
                start: String(data.get('start')),
                initial: amountsFrom(e.currentTarget),
                weekday: 2,
                weekend: 1.5,
                skip: false,
                logs: [],
              })
            }}
          >
            <h2>
              {plan.first ? 'First-year ' : ''}
              {plan.name}
            </h2>
            <p>
              These are the starting amounts. Change them to what you have left
              before logging your next meal.
            </p>
            <div className="fields">
              <label>
                Semester
                <select
                  value={Number(spring)}
                  onChange={(e) => {
                    setSpring(e.target.value === '1')
                    setGrad(false)
                  }}
                >
                  {terms.map((t, i) => (
                    <option key={t} value={i}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Start tracking
                <input
                  type="date"
                  key={min + max}
                  name="start"
                  min={min}
                  max={max}
                  defaultValue={defaultDate}
                  required
                />
              </label>
            </div>
            {spring && year === 1 && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={grad}
                  onChange={(e) => setGrad(e.target.checked)}
                />
                Graduating in May 2027
              </label>
            )}
            {!spring && year === 1 && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={transfer}
                  onChange={(e) => setTransfer(e.target.checked)}
                />
                New transfer or exchange student
              </label>
            )}
            {bc && plan.weekly && (
              <label>
                When do your weekly swipes reset?
                <select required name="reset" defaultValue="">
                  <option value="" disabled>
                    Choose your reset day
                  </option>
                  {weekdays.map((d, i) => (
                    <option key={d} value={i}>
                      {d}
                    </option>
                  ))}
                </select>
                <small>Use the day shown by Barnard Dining.</small>
              </label>
            )}
            <Amounts
              key={String(spring)}
              values={opening(plan)}
              plan={plan}
              spring={spring}
            />
            <small>
              {bc
                ? 'Include any carried points in your total. Unused Barnard meals expire each term. '
                : plan.weekly
                  ? 'Regular swipes refresh on Sundays. '
                  : ''}
              Plan through {fmt(max)}.{' '}
              {plan.id === 'ez19' ? 'EZ 19 excludes winter break.' : ''}{' '}
              {defaultDate > today
                ? 'You can plan ahead and log meals on your start date.'
                : ''}
            </small>
            {!bc &&
              spring &&
              today >= '2026-12-23' &&
              today <= '2026-12-31' && (
                <small className="todayTip">
                  Still on campus? Pick Fall 2026 to track winter break meals
                  through Dec 31.
                </small>
              )}
            {bc && (
              <small className="todayTip">
                Dates are for planning. Check your actual dining schedule with
                Barnard.
              </small>
            )}
            <button className="primary wide">Open my tracker →</button>
          </form>
        )}
      </section>
    </main>
  )
}
