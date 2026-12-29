import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Setup, Amounts, amountsFrom } from './Setup'
import { Forecast } from './Forecast'
import { Campus } from './Campus'
import {
  fmt,
  isMoney,
  labels,
  units,
  keysFor,
  weekdays,
  nyToday,
  plans,
  terms,
  years,
  wallet,
  windowFor,
  endDate,
  winter,
  noService,
  type Key,
  type Profile,
  type Wallet,
} from './model'
import './style.css'
import { Directory } from './Directory'
import { places, canLog, methodFor, type Method } from './locations'

const key = 'swipewise.2026-27.v1'
function read(): Profile | undefined {
  try {
    const x = JSON.parse(localStorage.getItem(key) || 'null')
    if (
      x &&
      plans.some((p) => p.id === x.plan) &&
      Array.isArray(x.logs) &&
      x.initial
    )
      return {
        ...x,
        year: plans.find((p) => p.id === x.plan)?.barnard
          ? 2
          : x.year === 0
            ? 0
            : 1,
      }
  } catch {
    /* Storage may be blocked. The app also works in memory. */
  }
}
function Modal({
  close,
  title,
  children,
}: {
  close: () => void
  title: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      className={title === 'Where can I use it?' ? 'placeDialog' : ''}
      ref={ref}
      onCancel={close}
      aria-labelledby="heading"
    >
      <div className="row">
        <h3 id="heading">{title}</h3>
        <button aria-label="Close" className="close" onClick={close}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  )
}
function Sources() {
  return (
    <>
      <p>
        SwipeWise is a student project. It doesn’t connect to your school
        account. Check your current dining balances and enter them here.
      </p>
      <div className="refs">
        {[
          ['First-year plans', 'content/first-year-dining-plans'],
          ['Returning student plans', 'student-dining-plans'],
          ['Sunday resets & rollover', 'content/dining-plan-policy'],
          [
            'Fall start dates',
            'news/new-student-orientation-program-nsop-2026-dining-service',
          ],
          ['Thanksgiving hours', 'news/thanksgiving-2026-operating-hours'],
          ['Winter break rules', 'news/winter-break-2026-operating-hours'],
        ].map(([name, path]) => (
          <a
            key={name}
            href={'https://dining.columbia.edu/' + path}
            target="_blank"
            rel="noreferrer"
          >
            {name}
          </a>
        ))}
        <a
          href="https://barnard.edu/bursar/tuition-and-fees"
          target="_blank"
          rel="noreferrer"
        >
          Barnard plans and points
        </a>
        <a
          href="https://barnard.edu/bursar/meal-plan-faq"
          target="_blank"
          rel="noreferrer"
        >
          Barnard dining and exchange
        </a>
        <a
          href="https://barnard.edu/reslife/winter-break-resources"
          target="_blank"
          rel="noreferrer"
        >
          Barnard break dates
        </a>
        <a
          href="https://www.acceptinglocations.com/columbia/"
          target="_blank"
          rel="noreferrer"
        >
          Columbia Flex merchants
        </a>
        <a
          href="https://registrar.columbia.edu/content/academic-calendar"
          target="_blank"
          rel="noreferrer"
        >
          Academic calendar
        </a>
      </div>
      <p>
        Spring dates follow Columbia’s service policy and academic calendar. For
        Spring 2027 we use May 14 for continuing students and May 18 for
        graduating Columbia seniors. Barnard planning runs through Dec 23 or May
        14. Confirm exact service dates and the Platinum reset day with Barnard.
      </p>
      <small>
        Saved only in this browser. Clearing site data removes your tracker.{' '}
        {document.documentElement.hasAttribute('data-static')
          ? 'Forecasts run on this device.'
          : 'The forecast API receives your plan ID, swipe count and expected daily usage.'}
      </small>
    </>
  )
}

function Dashboard({
  x,
  save,
  change,
  remove,
  today,
  tryDemo,
  demo = false,
  guide,
}: {
  demo?: boolean
  guide: (m: Method) => void
  tryDemo: () => void
  x: Profile
  save: (p: Profile) => void
  change: () => void
  remove: () => void
  today: string
}) {
  const p = plans.find((v) => v.id === x.plan)!
  const end = endDate(x.spring, x.graduating, p.barnard)
  const date = today < x.start ? x.start : today > end ? end : today
  const w = wallet(x, p, date)
  const { active, last } = windowFor(x, p, date)
  const paused = noService(date, p),
    preview = today !== date
  const [modal, show] = useState('')
  const [kind, setKind] = useState<Key>('regular')
  const close = () => show('')
  const inWinter = !p.barnard && winter(date)
  const keys = keysFor(p, x.spring)
  const canSpend = (k: Key) =>
    (!paused || isMoney(k)) &&
    w[k] > 0 &&
    !(k === 'rollover' && w.regular > 0) &&
    !(inWinter && k === 'extra')
  const usable = keys.filter(canSpend)
  const [selected, choosePlace] = useState('')
  const method = methodFor(kind, p.barnard)
  const locations = places.filter((l) => canLog(l, method, date))
  const location = locations.find((l) => l.name === selected) ?? locations[0]
  const addMeal = () => {
    setKind(usable[0] || 'regular')
    choosePlace('')
    show('log')
  }
  const [all, setAll] = useState(false)
  const logs = x.logs.map((e, i) => ({ ...e, i })).reverse()
  const extras = p.first ? 'Floating meals' : 'Complimentary meals'
  const display = (k: Key) => (k === 'extra' ? extras : labels[k])
  const allocation = w.regular + w.rollover
  const undo = (i: number) =>
    save({ ...x, logs: x.logs.filter((_, j) => i !== j) })
  function correct(next: Wallet) {
    save({ ...x, reconciled: { date, count: x.logs.length, values: next } })
    close()
  }
  return (
    <main className="dashboard">
      <div className="row dtop">
        <div>
          <small>
            {terms[Number(x.spring)]} · {years[x.year]}
          </small>
          <h2>
            {p.first ? 'First-year ' : ''}
            {p.name}
          </h2>
        </div>
        {!demo && (
          <button onClick={() => show('settings')} className="outline">
            My plan
          </button>
        )}
      </div>
      {preview && (
        <p className="notice">
          {today < x.start
            ? 'Planning ahead for ' +
              fmt(date) +
              '. Logging opens on that date.'
            : 'This term ended on ' +
              fmt(end) +
              '. Your final snapshot is below.'}{' '}
          <button className="link" onClick={change}>
            Change setup
          </button>{' '}
          ·{' '}
          <button className="link" onClick={tryDemo}>
            Try a demo
          </button>
        </p>
      )}
      {(inWinter || paused) && (
        <p className="notice">
          {paused
            ? 'No regular dining service modeled today. Log only confirmed purchases.'
            : 'Winter break meal service takes regular swipes only. Off-campus Flex is separate.'}{' '}
          <a
            href="https://dining.columbia.edu/content/locations-hours"
            target="_blank"
            rel="noreferrer"
          >
            Dining hours
          </a>
        </p>
      )}
      <div className="columns">
        <div className="stack">
          <section className="balance">
            <div className="tag">
              {p.weekly ? 'This week' : 'This term'} · {fmt(date)}
            </div>
            {p.meals === 0 ? (
              <>
                <div className="big pts">
                  {Number((w.points / 100).toFixed(2))}
                </div>
                <strong>points left</strong>
              </>
            ) : (
              <>
                <div className="big">
                  {w.regular}
                  <span> / {p.meals}</span>
                </div>
                <strong>swipes left</strong>
              </>
            )}
            <p>
              {p.weekly && last < end
                ? 'Resets ' + weekdays[x.reset ?? 0]
                : 'Through ' + fmt(end)}
            </p>
            <Campus />
          </section>
          <section className="panel pocket">
            <div className="row">
              <h3>My wallet</h3>
              <button
                className="link"
                onClick={() => show('edit')}
                disabled={today > end}
              >
                Edit balances
              </button>
            </div>
            {keys
              .filter(
                (k) => k !== 'regular' && (k !== 'rollover' || w.rollover > 0),
              )
              .map((k) => (
                <div className="row cash" key={k}>
                  <button
                    type="button"
                    className="link walletLink"
                    onClick={() => guide(methodFor(k, p.barnard))}
                  >
                    {display(k)}
                    {k === 'rollover' && w.regular > 0 ? ' · locked' : ''}
                  </button>
                  <b>{units(k, w[k])}</b>
                </div>
              ))}
            <button
              className="primary wide"
              onClick={addMeal}
              disabled={preview || !usable.length}
            >
              {p.meals ? '+ Log a meal' : '+ Log a purchase'}
            </button>
            {!usable.length && (
              <small>
                No available balance. Use Edit balances to update it.
              </small>
            )}
          </section>
          {p.meals > 0 && (
            <section className="panel pace">
              <h3>{active ? 'Your pace' : 'No dining days left'}</h3>
              {active > 0 ? (
                <p>
                  You have{' '}
                  <b>
                    {Number((allocation / active).toFixed(2))} swipes per dining
                    day
                  </b>{' '}
                  through {fmt(last)}
                  {w.rollover ? ' including your rollover' : ''}.{' '}
                  {active > 7
                    ? 'That’s about ' +
                      Math.floor((7 * allocation) / active) +
                      ' per week.'
                    : ''}
                </p>
              ) : (
                <p>Check your break settings and plan dates.</p>
              )}
            </section>
          )}
        </div>
        <div className="stack">
          {p.meals > 0 ? (
            <Forecast profile={x} plan={p} date={date} w={w} save={save} />
          ) : (
            <section className="panel pace">
              <h3>How far will my points go?</h3>
              <p>
                {active
                  ? 'You can spend about ' +
                    (Math.floor(w.points / active) / 100).toFixed(2) +
                    ' points per dining day through ' +
                    fmt(end) +
                    '.'
                  : 'No dining days left in this window.'}
              </p>
              <p>
                This plan covers purchases at Barnard. There are no included
                meal swipes.
              </p>
              <button className="link" onClick={() => guide('points')}>
                See where to use points →
              </button>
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
            </section>
          )}

          <section className="panel history">
            <div className="row">
              <h3>Meal log</h3>
              {logs.length > 3 && (
                <button className="link" onClick={() => setAll(!all)}>
                  {all ? 'Show less' : 'See all'}
                </button>
              )}
            </div>
            {!logs.length ? (
              <p>Nothing logged yet. Add your next meal here.</p>
            ) : (
              logs.slice(0, all ? logs.length : 3).map((e) => (
                <div className="row entry" key={e.i}>
                  <div>
                    <strong>{e.place}</strong>
                    <small>
                      {fmt(e.date)} · {display(e.kind)}
                    </small>
                  </div>
                  <b>−{units(e.kind, e.amount)}</b>
                  {e.i === x.logs.length - 1 &&
                    e.i >= (x.reconciled?.count ?? 0) && (
                      <button className="link" onClick={() => undo(e.i)}>
                        Undo
                      </button>
                    )}
                </div>
              ))
            )}
          </section>
        </div>
      </div>
      {modal === 'log' && (
        <Modal close={close} title={p.meals ? 'Log a meal' : 'Log a purchase'}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              const amount = isMoney(kind)
                ? Math.round(100 * Number(f.get('cost')))
                : 1
              if (amount <= 0 || amount > w[kind] || !canSpend(kind)) return
              save({
                ...x,
                logs: [
                  ...x.logs,
                  { kind, date, amount, place: String(f.get('place')) },
                ],
              })
              close()
            }}
          >
            <p>{fmt(date)} · New York</p>
            <label>
              Paid with
              <select
                value={kind}
                onChange={(e) => {
                  setKind(e.target.value as Key)
                  choosePlace('')
                }}
              >
                {usable.map((k) => (
                  <option value={k} key={k}>
                    {display(k)} ({units(k, w[k])} left)
                  </option>
                ))}
              </select>
            </label>
            <label>
              Where did you pay?
              <select
                name="place"
                value={
                  selected === 'Other' ? 'Other' : (location?.name ?? 'Other')
                }
                onChange={(e) => choosePlace(e.target.value)}
              >
                {[...new Set(locations.map((l) => l.area))].map((a) => (
                  <optgroup label={a} key={a}>
                    {locations
                      .filter((l) => l.area === a)
                      .map((l) => (
                        <option key={l.name} value={l.name}>
                          {l.name}
                          {l.check.includes(method) ? ' · check first' : ''}
                        </option>
                      ))}
                  </optgroup>
                ))}
                <option value="Other">Other · confirmed purchase</option>
              </select>
            </label>
            {selected !== 'Other' && location && (
              <small>
                {location.where}{' '}
                {location.check.includes(method)
                  ? 'Confirm acceptance before paying.'
                  : ''}
              </small>
            )}
            {isMoney(kind) ? (
              <label>
                {kind === 'points' ? 'Points spent' : 'Amount in dollars'}
                <input
                  key={kind}
                  name="cost"
                  type="number"
                  required
                  min=".01"
                  max={w[kind] / 100}
                  step=".01"
                  inputMode="decimal"
                />
              </label>
            ) : (
              <small>One meal will be taken from this balance.</small>
            )}
            <button className="primary wide">
              {isMoney(kind) ? 'Save purchase' : 'Log 1 swipe'}
            </button>
          </form>
        </Modal>
      )}
      {modal === 'edit' && (
        <Modal close={close} title="Edit balances">
          <p>
            Enter what you have left as of {fmt(date)}. Past entries stay in the
            log but can no longer be undone.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              correct(amountsFrom(e.currentTarget))
            }}
          >
            <Amounts plan={p} spring={x.spring} values={w} />
            <button className="primary wide">Save changes</button>
          </form>
        </Modal>
      )}
      {modal === 'settings' && (
        <Modal close={close} title="My plan">
          <p>
            {years[x.year]} · {terms[Number(x.spring)]} · {p.name}
          </p>
          <p>
            {p.meals} swipes per {p.weekly ? 'week' : 'term'} and{' '}
            {p.barnard ? p.points + ' points' : p.extra + ' extra meals'} per
            term.{' '}
            {p.barnard && p.weekly
              ? 'Resets on ' + weekdays[x.reset ?? 0] + '. '
              : ''}{' '}
            Tracking from {fmt(x.start)} through {fmt(end)}.
          </p>
          <button className="primary wide" onClick={change}>
            Choose a different plan or date
          </button>
          <p>
            Setting up another plan replaces this tracker after confirmation.
            Enter any carried balances on the new plan.
          </p>
          <button className="link danger" onClick={remove}>
            Delete my tracker
          </button>
        </Modal>
      )}
    </main>
  )
}

function App() {
  const [profile, set] = useState(read)
  const [setup, configure] = useState(!profile)
  const [info, show] = useState(false)
  const [guide, guideTo] = useState<Method | 'all'>()
  const [demo, tryIt] = useState<Profile>()
  const [warning, warn] = useState(false)
  const [today, setToday] = useState(nyToday)
  useEffect(() => {
    const timer = setInterval(() => setToday(nyToday()), 30000)
    return () => clearInterval(timer)
  }, [])
  function save(x: Profile) {
    set(x)
    try {
      localStorage.setItem(key, JSON.stringify(x))
      warn(false)
    } catch {
      warn(true)
    }
  }
  function remove() {
    if (confirm('Delete this plan and every meal in this browser?')) {
      try {
        localStorage.removeItem(key)
      } catch {
        warn(true)
      }
      set(undefined)
      configure(true)
    }
  }
  return (
    <>
      <header className="row">
        <div className="logo">
          <span aria-hidden="true">🦁</span> SwipeWise
        </div>
        <nav>
          <button className="link" onClick={() => guideTo('all')}>
            Where to pay
          </button>
          <button className="link" onClick={() => show(true)}>
            Plan guide
          </button>
        </nav>
      </header>
      {warning && (
        <p className="notice">
          This browser blocked saving. Changes will be lost when you close the
          page.
        </p>
      )}
      {demo ? (
        <>
          <div className="row notice">
            Demo · Changes here won’t be saved.{' '}
            <button className="link" onClick={() => tryIt(undefined)}>
              Exit demo
            </button>
          </div>
          <Dashboard
            demo
            key="sample"
            guide={guideTo}
            today={demo.start}
            x={demo}
            save={tryIt}
            change={() => tryIt(undefined)}
            remove={() => tryIt(undefined)}
            tryDemo={() => {}}
          />
        </>
      ) : setup || !profile ? (
        <Setup
          today={today}
          save={(x) => {
            if (profile && !confirm('Replace your saved tracker and meal log?'))
              return
            save(x)
            configure(false)
            window.scrollTo(0, 0)
          }}
          cancel={profile ? () => configure(false) : undefined}
        />
      ) : (
        <Dashboard
          key={today}
          guide={guideTo}
          tryDemo={() =>
            tryIt({
              ...profile,
              start: profile.spring ? '2027-02-15' : '2026-10-05',
              logs: [],
              reconciled: undefined,
            })
          }
          today={today}
          x={profile}
          save={save}
          change={() => {
            configure(true)
            window.scrollTo(0, 0)
          }}
          remove={remove}
        />
      )}
      <footer>
        Columbia &amp; Barnard · Independent student project · Saved in this
        browser
      </footer>
      {guide && (
        <Modal title="Where can I use it?" close={() => guideTo(undefined)}>
          <Directory initial={guide === 'all' ? undefined : guide} />
        </Modal>
      )}
      {info && (
        <Modal title="Plan guide" close={() => show(false)}>
          <Sources />
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
