import { useState } from 'react'
import { methods, places, exchangeActive, type Method } from './locations'
import { nyToday } from './model'
const filters = ['all', ...Object.keys(methods)] as const
const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
export function Directory({ initial }: { initial?: Method }) {
  const [method, set] = useState<string>(initial ?? 'all')
  const [q, search] = useState('')
  const matches = places.filter(
    (p) =>
      (method === 'all' ||
        [...p.accepts, ...p.check].some((m) => m === method)) &&
      plain([p.name, p.where, p.area].join(' ')).includes(plain(q)),
  )
  return (
    <div className="directory">
      <div className="filterbar">
        <input
          type="search"
          value={q}
          onChange={(e) => search(e.target.value)}
          placeholder="Search a name, building or street"
          aria-label="Search locations"
        />
        <div className="buttons">
          {filters.map((m) => (
            <button key={m} aria-pressed={method === m} onClick={() => set(m)}>
              {m === 'all' ? 'All' : methods[m as Method]}
            </button>
          ))}
        </div>
      </div>
      <div className="dirBody" key={method + q}>
        <small>
          Regular semester · {matches.length}{' '}
          {matches.length === 1 ? 'listing' : 'listings'} · Updated Dec 2026
        </small>
        <p>
          Only the listed branches are included. A question mark means check
          with the cashier first.{' '}
          <a
            href="https://www.acceptinglocations.com/columbia/"
            target="_blank"
            rel="noreferrer"
          >
            Latest Flex list
          </a>
        </p>
        {!exchangeActive(nyToday()) && (
          <p className="pause">
            Cross-campus swipes are outside the listed exchange dates today.{' '}
            <a
              href="https://dining.columbia.edu/content/locations-hours"
              target="_blank"
              rel="noreferrer"
            >
              Check hours
            </a>
          </p>
        )}
        {method === 'flex' && (
          <p>
            Barnard accepts Columbia Flex at select counters. We couldn’t verify
            which ones. Barnard Flex plans have separate points.
          </p>
        )}
        {method === 'barnard' && (
          <p>
            Barnard confirms four Columbia locations. Other exchange locations
            listed by Columbia are marked for confirmation.
          </p>
        )}
        {!matches.length && (
          <p>
            Nothing found. Try another payment type or{' '}
            <button
              className="link"
              onClick={() => {
                set('all')
                search('')
              }}
            >
              clear filters
            </button>
            .
          </p>
        )}
        {[...new Set(matches.map((p) => p.area))].map((a) => (
          <section key={a}>
            <h4>{a}</h4>
            {matches
              .filter((p) => p.area === a)
              .map((p) => (
                <div className="listing" key={p.name}>
                  <strong>{p.name}</strong>
                  <small>{p.where}</small>
                  <div className="pills">
                    {[...p.accepts, ...p.check].map((m) => (
                      <span
                        key={m}
                        className={p.check.includes(m) ? 'maybe' : ''}
                      >
                        {methods[m]}
                        {p.check.includes(m) ? ' ?' : ''}
                      </span>
                    ))}
                  </div>
                  {p.note && <small>{p.note}</small>}
                </div>
              ))}
          </section>
        ))}
        <small>
          Hours and payment rules can change, especially over breaks.{' '}
          <a
            href="https://barnard.edu/bursar/meal-plan-faq"
            target="_blank"
            rel="noreferrer"
          >
            Barnard guide
          </a>{' '}
          ·{' '}
          <a
            href="https://dining.columbia.edu/content/dining-plan-policy"
            target="_blank"
            rel="noreferrer"
          >
            Exchange policy
          </a>
        </small>
      </div>
    </div>
  )
}
