import { shortenTrip } from '../travel'
import { useState, useMemo, type ReactNode } from 'react'
import { Dialog, FriendPicker } from './Planner'
import { DayMap } from './DayMap'
import { Header } from '../components/UI'
import { catalog, near, optimize, suggest, point } from '../route'
import { places } from '../data'
import {
  titleOf,
  personalAddition,
  additionalDays,
  type Trip,
  type Plan,
} from '../trips'
import './tripTools.css'

export function lengthText(days: number) {
  return (
    days +
    (days === 1 ? ' day' : ' days') +
    ' · ' +
    (days - 1) +
    (days === 2 ? ' night' : ' nights')
  )
}
type Props = {
  trip: Trip
  day: number
  close: () => void
  write: (t: Trip) => void
}
export function TripLength({
  trip,
  close,
  apply,
}: {
  trip: Trip
  close: () => void
  apply: (schedule: string[][], kept: string[], excluded: string[]) => void
}) {
  const [days, set] = useState(trip.days)
  const [editing, setEditing] = useState(false)
  const [drafts, setDrafts] = useState<Record<number, Set<string>>>({})
  const automatic = useMemo(
    () => (days < trip.days ? shortenTrip(trip, days) : null),
    [trip, days],
  )
  const custom = drafts[days]
  const shorter = useMemo(
    () => (automatic && custom ? shortenTrip(trip, days, custom) : automatic),
    [automatic, custom, trip, days],
  )
  const proposed = useMemo(() => additionalDays(trip, days), [trip, days])
  const extending = days > trip.days
  const options = automatic
    ? trip.schedule.flat().filter((n) => !automatic.required.includes(n))
    : proposed.flat()
  const defaults = options.filter((n) => !automatic?.removed.includes(n))
  const checked = custom ?? new Set(defaults)
  function changePick(name: string) {
    const next = new Set(checked)
    if (!next.delete(name)) next.add(name)
    const updated = { ...drafts, [days]: next }
    if (next.size === defaults.length && defaults.every((n) => next.has(n)))
      delete updated[days]
    setDrafts(updated)
  }
  const added = proposed.map((stops) => stops.filter((n) => checked.has(n)))
  const preview = shorter?.schedule ?? added
  const omitted = options.length - checked.size
  const offset = extending ? trip.days : 0
  const visits = added.flat().length
  const empty = added.filter((d) => !d.length).length
  return (
    <Dialog title="Trip length" close={close}>
      <div className="tripTool">
        <h2>Trip length</h2>
        <p>Swipe to browse, then tap to select.</p>
        <div className="lengthChoices">
          {Array.from({ length: 14 }, (_, i) => (
            <button
              key={i}
              ref={(el) => {
                if (
                  el &&
                  i + 1 === trip.days &&
                  !el.parentElement!.dataset.ready
                ) {
                  requestAnimationFrame(() => {
                    if (el.isConnected && el.parentElement)
                      el.parentElement.scrollLeft = el.offsetLeft - 16
                  })
                  el.parentElement!.dataset.ready = '1'
                }
              }}
              aria-pressed={days === i + 1}
              onClick={() => {
                set(i + 1)
                setEditing(false)
              }}
            >
              {lengthText(i + 1)}
            </button>
          ))}
        </div>
        {days !== trip.days && (
          <div className="shortPreview">
            {shorter ? (
              <p role="status">
                {shorter.total} {shorter.total === 1 ? 'visit' : 'visits'}{' '}
                planned.{' '}
                {shorter.required.length > 0 && 'All your picks are included. '}
                {shorter.removed.length > 0 && (
                  <>
                    {shorter.removed.length}{' '}
                    {shorter.removed.length === 1
                      ? 'suggestion'
                      : 'suggestions'}{' '}
                    left out.
                  </>
                )}
              </p>
            ) : (
              <p role="status">
                {visits > 0 ? (
                  <>
                    Bee will add {visits} new{' '}
                    {visits === 1 ? 'visit' : 'visits'} and keep your current
                    schedule.
                  </>
                ) : options.length ? (
                  'No new visits selected.'
                ) : (
                  'Bee found no new places that fit this trip.'
                )}
                {empty > 0 && (
                  <>
                    {' '}
                    {empty === 1 ? 'One day is' : empty + ' days are'} free for
                    you to plan.
                  </>
                )}
              </p>
            )}
            {options.length > 0 && (
              <div className="previewTabs">
                <button
                  aria-pressed={!editing}
                  onClick={() => setEditing(false)}
                >
                  Daily plan
                </button>
                <button aria-pressed={editing} onClick={() => setEditing(true)}>
                  Bee picks · {checked.size}/{options.length}
                </button>
              </div>
            )}
            {editing ? (
              <div className="pickEditor">
                <div>
                  <span>Check the places to keep.</span>
                  <button
                    disabled={!custom}
                    onClick={() => {
                      const next = { ...drafts }
                      delete next[days]
                      setDrafts(next)
                    }}
                  >
                    Reset
                  </button>
                </div>
                <div className="pickChecks">
                  {options.map((n) => (
                    <label key={n}>
                      <input
                        type="checkbox"
                        checked={checked.has(n)}
                        onChange={() => changePick(n)}
                      />
                      <span>{n}</span>
                      {extending && (
                        <small>
                          Day{' '}
                          {offset +
                            1 +
                            proposed.findIndex((stops) => stops.includes(n))}
                        </small>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            ) : (
              <div className="previewDays">
                {preview.map((stops, i) => (
                  <details key={i}>
                    <summary>
                      Day {offset + i + 1} · {stops.length}{' '}
                      {stops.length === 1 ? 'visit' : 'visits'}
                    </summary>
                    {!stops.length && (
                      <p className="freeDay">
                        Free day. You can add a place later.
                      </p>
                    )}
                    <ol>
                      {stops.map((n, j) => (
                        <li key={j}>{n}</li>
                      ))}
                    </ol>
                  </details>
                ))}
                {omitted > 0 && (
                  <button
                    className="reviewOmitted"
                    onClick={() => setEditing(true)}
                  >
                    Review omitted Bee picks ({omitted})　›
                  </button>
                )}
              </div>
            )}
            {shorter?.busy && (
              <p className="lengthWarning">
                This schedule is busy. Check the visit times before you go.
              </p>
            )}
            {shorter?.over && (
              <p className="lengthWarning">
                Some visits exceed the daily budget.
              </p>
            )}
          </div>
        )}
        {days !== trip.days && (
          <button
            className="primary"
            onClick={() =>
              apply(
                shorter?.schedule ?? [...trip.schedule, ...added],
                options.filter((n) => checked.has(n) && !defaults.includes(n)),
                defaults.filter((n) => !checked.has(n)),
              )
            }
          >
            Apply changes
          </button>
        )}
        <button className="outline cancelTool" onClick={close}>
          Cancel
        </button>
      </div>
    </Dialog>
  )
}
export function Invite({
  trip,
  removed,
  write,
  close,
}: Omit<Props, 'day'> & { removed: string[] }) {
  const [pick, set] = useState(false),
    [copied, mark] = useState('')
  const [code] = useState(
    () => trip.code || String(10000 + Math.floor(Math.random() * 90000)),
  )
  function add(names: string[]) {
    write({
      ...trip,
      saved: false,
      party: 'Group',
      code,
      members: [
        ...(trip.members ??
          (trip.party === 'Group' && !trip.joined ? ['Maya'] : [])),
        ...names,
      ],
      vote: undefined,
      lastChange: undefined,
    })
  }
  if (pick)
    return (
      <FriendPicker p={trip} removed={removed} dismiss={close} invite={add} />
    )
  return (
    <Dialog title="Invite travelers" close={close}>
      <h2>Invite travelers</h2>
      <p>
        Copy a trip code or invite friends directly. Joining is simulated on
        this device.
      </p>
      <button
        className="tripcode"
        onClick={async () => {
          if (!trip.code) add([])
          try {
            await navigator.clipboard.writeText(code)
            mark('Copied')
          } catch {
            mark('Select to copy')
          }
        }}
      >
        <small>{copied || 'Copy trip code'}</small>
        {code}
      </button>
      <button className="primary" onClick={() => set(true)}>
        Invite PlanBee friends
      </button>
    </Dialog>
  )
}
const sources = [
  ['Search places', 'search'],
  ['Favourites', 'heart'],
  ['Nearby places', 'near'],
  ['Bee suggestions', 'suggest'],
]
export function AddPlace({
  trip,
  day,
  close,
  favorites,
  add,
}: Omit<Props, 'write'> & {
  favorites: string[]
  add: (name: string) => void
}) {
  const [source, set] = useState(''),
    [query, search] = useState('')
  const all = catalog(trip.city).filter(
    (n) => !trip.schedule.flat().includes(n),
  )
  const anchor = trip.schedule[day].at(-1)
  const list =
    source === 'Favourites'
      ? all.filter((n) => favorites.includes(n))
      : source === 'Nearby places'
        ? near(trip.city, anchor || places[trip.city][0], all)
        : source === 'Bee suggestions'
          ? suggest(trip, day, all)
          : all.filter((n) =>
              n.toLowerCase().includes(query.toLowerCase().trim()),
            )
  return (
    <Dialog title={source || 'Add a place'} close={close} sheet>
      <div className="placeTool">
        <h2>
          {source || 'Add a place'}
          <small>Day {day + 1}</small>
        </h2>
        {!source ? (
          sources.map(([title, icon]) => (
            <button key={title} className="source" onClick={() => set(title)}>
              <span>
                <img src={'/planner/add-' + icon + '.svg'} alt="" />
              </span>
              {title}
              <b>›</b>
            </button>
          ))
        ) : (
          <>
            {source === 'Search places' && (
              <input
                type="search"
                aria-label="Search places"
                placeholder={'Search in ' + trip.city}
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            )}
            {source === 'Nearby places' && (
              <p>
                Approximate map distance from {anchor || places[trip.city][0]}.
              </p>
            )}
            {source === 'Favourites' && <p>Saved places in {trip.city}.</p>}
            {source === 'Bee suggestions' && (
              <p>Based on your interests and today’s stops.</p>
            )}
            <div className="placeResults">
              {list.map((n) => (
                <button className="source" key={n} onClick={() => add(n)}>
                  {n}
                  <b>＋</b>
                </button>
              ))}
              {!list.length && (
                <p>
                  {!all.length
                    ? 'All available places in ' +
                      trip.city +
                      ' are already in your trip.'
                    : source === 'Favourites'
                      ? 'No more saved places here. Try Search places.'
                      : 'No matches. Try another option.'}
                </p>
              )}
            </div>
          </>
        )}
        <button
          className="outline cancelTool"
          onClick={() => (source ? set('') : close())}
        >
          {source ? 'Back' : 'Cancel'}
        </button>
      </div>
    </Dialog>
  )
}
export function Optimize({ trip, day, close, write }: Props) {
  const result = optimize(trip, trip.schedule[day])
  return (
    <Dialog title="Optimize route" close={close}>
      <div className="tripTool">
        <h2>Optimize route</h2>
        {result ? (
          <>
            <div className="estimate">
              <strong>
                {result.before} min → {result.after} min
              </strong>
              <small>Estimated travel time</small>
              {result.before > result.after && (
                <b>Save {result.before - result.after} min</b>
              )}
            </div>
            <h3>Suggested order</h3>
            <ol>
              {result.order.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ol>
            {result.after < result.before ? (
              <button
                className="primary"
                onClick={() => {
                  write({
                    ...trip,
                    saved: false,
                    schedule: trip.schedule.map((s, i) =>
                      i === day ? result.order : s,
                    ),
                    vote: undefined,
                    lastChange: {
                      createdAt: Date.now(),
                      text: 'Bee updated the route',
                      day,
                      schedule: trip.schedule,
                      adjustments: trip.adjustments,
                      saved: trip.saved,
                    },
                  })
                  close()
                }}
              >
                Apply route
              </button>
            ) : (
              <p>Bee found no shorter route for this day.</p>
            )}
          </>
        ) : (
          <p>Some visits don’t have map positions yet.</p>
        )}
        <button className="outline" onClick={close}>
          Keep current order
        </button>
      </div>
    </Dialog>
  )
}
export function ExploreMap({
  plan,
  trips,
  heart,
  begin,
  write,
}: {
  plan: Plan
  trips: Trip[]
  heart: (name: string) => ReactNode
  begin: (city: string, n: string[]) => void
  write: (t: Trip) => void
}) {
  const [city, setCity] = useState(plan.city || trips[0]?.city || 'Rome')
  const [selected, pick] = useState(''),
    [target, choose] = useState('')
  const stops = places[city].filter((n) => point(city, n)),
    name = selected || stops[0]
  const options = trips.filter(
    (t) => t.city === city && !t.schedule.flat().includes(name),
  )
  return (
    <>
      <Header title="Explore the map" />
      <div className="exploreMap">
        <select
          aria-label="City"
          value={city}
          onChange={(e) => {
            setCity(e.target.value)
            pick('')
            choose('')
          }}
        >
          {Object.keys(places).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <DayMap
          trip={{ city, schedule: [stops] }}
          day={0}
          explore={{
            selected: name,
            pick: (n) => {
              pick(n)
              choose('')
            },
          }}
        />
        <section>
          <div className="mapFocus">
            <h2>{name}</h2>
            {heart(name)}
          </div>
          <button
            className="primary"
            onClick={() =>
              begin(city, [
                ...new Set([...(plan.city === city ? plan.stops : []), name]),
              ])
            }
          >
            Add to plan
          </button>
          {!!options.length && (
            <select
              aria-label="Add to existing trip"
              value={target}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">Add to existing trip…</option>
              {options.map((t) => (
                <option key={t.id} value={t.id}>
                  {titleOf(t)}
                </option>
              ))}
            </select>
          )}
          {options
            .find((t) => t.id === target)
            ?.schedule.map((_, i) => (
              <button
                key={i}
                className="outline"
                onClick={() => {
                  const t = options.find((t) => t.id === target)!
                  write({
                    ...t,
                    ...personalAddition(t, name),
                    saved: false,
                    lastChange: undefined,
                    schedule: t.schedule.map((s, d) =>
                      i === d ? [...s, name] : s,
                    ),
                  })
                  location.hash = 'itinerary/' + target + '/' + i
                }}
              >
                Add to Day {i + 1}
              </button>
            ))}
          <h3>Places on this map</h3>
          {stops.map((n, i) => (
            <button
              className="source"
              key={n}
              aria-pressed={name === n}
              onClick={() => {
                pick(n)
                choose('')
                document.querySelector('main')?.scrollTo(0, 0)
              }}
            >
              <span>{i + 1}</span>
              {n}
            </button>
          ))}
        </section>
      </div>
    </>
  )
}
