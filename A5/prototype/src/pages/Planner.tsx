import { goBack } from '../navigation'
import { friends, travelers, travelerCount, overlap } from '../group'
import { useState, useRef, useEffect, type ReactNode } from 'react'
import { Header, HomeLink } from '../components/UI'
import { places } from '../data'
import { fresh, dayString, titleOf, summary, type Plan } from '../trips'

const styles = ['Food', 'Shopping', 'Culture', 'Relax', 'Family', 'Museums']
const icons = ['◉', '◇', '◫', '○', '⌂', '▱']
const extras = [
  'Nature',
  'Architecture',
  'Nightlife',
  'Photography',
  'Beaches',
  'Music',
  'Art',
  'Local markets',
  'History',
  'Hiking',
  'Wellness',
  'Sports',
]
const cities = [
  'Milan',
  'Florence',
  'Rome',
  'Paris',
  ...Object.keys(places).filter(
    (c) => !['Milan', 'Florence', 'Rome', 'Paris'].includes(c),
  ),
]
export function Dialog({
  title,
  children,
  close,
  sheet = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  sheet?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={sheet ? 'drawer' : 'popup'}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div>
        <button className="dismiss" aria-label="Close" onClick={close}>
          ×
        </button>
        {children}
      </div>
    </dialog>
  )
}
function Top({ back }: { back: () => void }) {
  return (
    <header className="planHead">
      <button aria-label="Back" onClick={back}>
        <img alt="" src="/planner/planArrowLeft.svg" />
      </button>
      <div>
        <small>NEW TRIP</small>Plan your itinerary
      </div>
      <HomeLink />
    </header>
  )
}
type Props = {
  p: Plan
  update: (p: Plan) => void
  save: () => void
  finish: (p: Plan) => void
  step: string
  removed: string[]
  existing: Plan[]
}
export function Members({
  p,
  edit,
  compact = false,
}: {
  p: Plan
  edit?: () => void
  compact?: boolean
}) {
  return (
    <>
      {travelers(p).map(({ name: n, budget, availability, priority }, i) => (
        <div className="person" key={n}>
          <strong>
            <b>{n[0]}</b>
            {n}
            {!i && edit && <button onClick={edit}>Edit</button>}
          </strong>
          {compact ? (
            <small>
              {priority} · {budget} · {availability}
            </small>
          ) : (
            <dl>
              <dt>Daily budget</dt>
              <dd>{budget}</dd>
              <dt>Availability</dt>
              <dd>{availability}</dd>
              <dt>Top interest</dt>
              <dd>{priority}</dd>
            </dl>
          )}
        </div>
      ))}
    </>
  )
}
export function Planner({
  p,
  update,
  save,
  finish,
  step,
  existing,
  removed,
}: Props) {
  const [dialog, setDialog] = useState('')
  const [city, setCity] = useState(p.city)
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [progress, setProgress] = useState(0)
  const [copied, setCopied] = useState(false)
  const [date, setDate] = useState(p.start)
  const [end, setEnd] = useState(p.start ? dayString(p.start, p.days - 1) : '')
  const patch = (delta: Partial<Plan>) => update({ ...p, ...delta })
  const dismiss = () => setDialog('')
  const go = (s: string) => {
    location.hash = s
  }

  const startGeneration = () => {
    setProgress(10)
  }
  useEffect(() => {
    if (!progress) return
    const id = setTimeout(() => {
      if (progress === 100) finish(p)
      else setProgress(progress + 30)
    }, 400)
    return () => clearTimeout(id)
  }, [progress, p, finish])
  function choose(c: string) {
    setCity(c)
    setOpen(false)
    if (
      c !== p.city &&
      existing.some((t) => t.id === p.id && 'schedule' in t)
    ) {
      update({ ...fresh(), city: c })
      setDate('')
      setEnd('')
      return
    }
    patch({
      city: c,
      excluded: c === p.city ? p.excluded : [],
      stops: c === p.city ? p.stops : [],
    })
  }
  function chip(t: string, index?: number) {
    const on = p.interests.includes(t)
    return (
      <button
        key={t}
        aria-pressed={on}
        onClick={() =>
          patch({
            interests: on
              ? p.interests.filter((x) => x !== t)
              : [...p.interests, t],
          })
        }
      >
        {index !== undefined && <span aria-hidden>{icons[index]}</span>}
        {t}
      </button>
    )
  }
  const footer = (t: string, click: () => void, disabled = false) => (
    <footer className="nextBar">
      <button className="primary" onClick={click} disabled={disabled}>
        {t}
      </button>
    </footer>
  )
  if (progress)
    return (
      <div className="loading" role="status">
        <HomeLink />
        <img alt="" src="/planner/loadingPlanBeeFlight.svg" />
        <h1>Creating your itinerary</h1>
        <p>
          {progress < 70
            ? 'Matching your preferences…'
            : 'Organizing your stops…'}
        </p>
        <progress value={progress} max="100" />
        <div>
          Matching activities <strong>{progress}%</strong>
        </div>
      </div>
    )
  if (step === 'join')
    return (
      <div className="wizard">
        <Header title="Join a trip" />
        <section>
          <h1>Enter your trip code</h1>
          <p>Use the five-digit code your organizer shared with you.</p>
          <input
            className="tripcode"
            aria-label="Trip code"
            placeholder="– – – – –"
            inputMode="numeric"
            maxLength={5}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, ''))
              setError('')
            }}
          />
          <button
            className="outline"
            onClick={async () => {
              try {
                const c = (await navigator.clipboard.readText()).trim()
                if (!/^\d{5}$/.test(c)) throw Error()
                setCode(c)
                setError('')
              } catch {
                setError('Enter the five digits manually.')
              }
            }}
          >
            Paste invite code
          </button>
          <small>Demo invitation · 12345</small>
          {error && <p role="alert">{error}</p>}
        </section>
        {footer(
          'Join trip',
          () => {
            const match = existing.find(
              (t) => t.code === code && t.party === 'Group' && !t.joined,
            )
            if (!match && code !== '12345') {
              setError('Trip not found. Check your code and try again.')
              return
            }
            const initial = fresh()
            update({
              ...initial,
              ...(match
                ? {
                    organizerId: match.id,
                    city: match.city,
                    start: match.start,
                    title: match.title,
                    days: match.days,
                    members: match.members,
                    interests: match.interests,
                    stops: match.stops,
                    excluded: match.excluded,
                    community: match.community,
                  }
                : {
                    city: 'Rome',
                    days: 5,
                    title: 'Rome with friends',
                  }),
              id: initial.id,
              budget: initial.budget,
              availability: initial.availability,
              priority: initial.priority,
              party: 'Group',
              code,
              joined: true,
              host: match
                ? {
                    budget: match.budget,
                    availability: match.availability,
                    priority: match.priority,
                  }
                : undefined,
            })
            go('preferences')
          },
          code.length !== 5,
        )}
      </div>
    )
  if (step === 'preferences')
    return (
      <div className="wizard">
        <Header title="Your preferences" />
        <section>
          <h1>What works for you?</h1>
          <p>Bee will use your choices to plan a trip just for you.</p>
          {(
            [
              [
                'budget',
                'Daily budget',
                'Per person, excluding accommodation',
                ['Up to €40', '€40–80', '€80+'],
              ],
              [
                'availability',
                'Availability',
                'When would you like to explore?',
                ['Morning', 'Afternoon', 'Evening', 'All day'],
              ],
              [
                'priority',
                'Top interest',
                'What would you most like to do?',
                ['Culture', 'Food', 'Outdoors', 'Relax'],
              ],
            ] as const
          ).map(([field, name, hint, opts], i) => (
            <div className="pref" key={field}>
              <small>
                0{i + 1}　{name}
              </small>
              <p>{hint}</p>
              <div>
                {opts.map((t) => (
                  <button
                    key={t}
                    aria-pressed={p[field] === t}
                    onClick={() => patch({ [field]: t })}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>
        {footer('Review group preferences  →', () => go('group'))}
      </div>
    )
  if (step === 'group')
    return (
      <div className="wizard">
        <Header title="Group preferences" />
        <section>
          <h1>{titleOf(p)}</h1>
          <p>
            {summary(p)}　·　{travelerCount(p)}　·　Trip code {p.code}
          </p>
          <Members p={p} edit={() => go('preferences')} />
          <div className="beeHint">
            <img alt="" src="/planner/teamPlanBee.svg" />
            {travelers(p).length === 1
              ? 'Only you have joined so far. I’ll use your preferences.'
              : overlap(p)
                ? 'Shared time · ' +
                  overlap(p) +
                  '. I’ll balance everyone’s interests and track costs per traveler.'
                : 'Your hours don’t overlap. I’ll plan separate visits unless you change your availability.'}
          </div>
        </section>
        {footer('Generate itinerary  →', startGeneration)}
      </div>
    )
  if (step === 'travelers' || step === 'invite')
    return (
      <div className="wizard">
        <Top back={goBack} />
        <section>
          <small>05 — Travelers</small>
          <h1>Who’s traveling?</h1>
          {(['Solo', 'Group'] as const).map((party, i) => (
            <button
              key={party}
              className="party"
              aria-pressed={p.party === party}
              onClick={() =>
                patch({
                  party,
                  joined: false,
                  host: undefined,
                  members:
                    party === 'Group' && p.party === 'Group'
                      ? (p.members ?? [])
                      : [],
                  code:
                    party === 'Solo'
                      ? ''
                      : p.code ||
                        String(10000 + Math.floor(Math.random() * 90000)),
                })
              }
            >
              <img src={'/planner/whoRadio' + (i ? '1' : '') + '.svg'} alt="" />
              <span>
                {party} trip
                <small>
                  {i ? 'I’m traveling with others' : 'I’m traveling on my own'}
                </small>
              </span>
            </button>
          ))}
        </section>
        {footer(
          'Next page  →',
          () => (p.party === 'Group' ? go('invite') : startGeneration()),
          !p.party,
        )}
        {step === 'invite' && dialog !== 'friends' && (
          <Dialog close={goBack} title="Invite travel buddies">
            <div className="pair">
              <img src="/planner/pairPlanBee.svg" alt="" />
              <img src="/planner/pairPlanBee1.svg" alt="" />
            </div>
            <h2>Invite travel buddies</h2>
            <p>Tap to copy the code and share it with friends.</p>
            <button
              className="tripcode"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(p.code)
                  setError('')
                  setCopied(true)
                } catch {
                  setError('Select the code to copy it.')
                }
              }}
            >
              <small>{copied ? 'Copied' : 'Trip code'}</small>
              {p.code}
            </button>
            {error && <small>{error}</small>}
            <div className="line">
              Travelers<small>{travelers(p).length} joined</small>
            </div>
            {travelers(p).map(({ name: t }, i) => (
              <div className="line" key={t}>
                <b>{t[0]}</b>
                {t}
                <small>{i ? 'Joined' : 'Organizer'}</small>
              </div>
            ))}
            <button
              className="outline inviteFriends"
              onClick={() => {
                setDialog('friends')
              }}
            >
              Invite PlanBee friends
            </button>
            <button className="primary" onClick={() => go('preferences')}>
              Done
            </button>
          </Dialog>
        )}
        {dialog === 'friends' && (
          <FriendPicker
            p={p}
            removed={removed}
            dismiss={dismiss}
            invite={(names) =>
              patch({ members: [...(p.members ?? []), ...names] })
            }
          />
        )}
      </div>
    )
  const results = cities.filter((c) =>
    c.toLowerCase().startsWith(city.trim().toLowerCase()),
  )
  return (
    <div className="wizard planner">
      <Top back={goBack} />
      <section>
        <div className="part">
          <small>01 — Destination</small>
          <h1>Where do you want to go?</h1>
          <div
            className="cityInput"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
            }}
          >
            <img alt="" src="/planner/planSearch.svg" />
            <input
              type="search"
              autoComplete="off"
              aria-label="Destination"
              placeholder="Search for a city"
              value={city}
              onFocus={(e) => {
                setOpen(true)
                e.target.select()
              }}
              onChange={(e) => {
                const value = e.target.value
                const match = cities.find(
                  (c) => c.toLowerCase() === value.trim().toLowerCase(),
                )
                if (match) {
                  choose(match)
                } else {
                  setCity(value)
                  setOpen(true)
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setOpen(false)
                if (e.key === 'Enter' && results.length) choose(results[0])
              }}
            />
            {open && (
              <div className="matches">
                {results.map((c) => (
                  <button
                    key={c}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(c)}
                  >
                    {c}
                  </button>
                ))}
                {!results.length && <p>No cities found</p>}
              </div>
            )}
          </div>
          <div className="popular">
            Popular:{' '}
            {cities.slice(0, 4).map((c) => (
              <button key={c} onClick={() => choose(c)}>
                {c}
              </button>
            ))}
          </div>
          {p.stops.length > 0 && (
            <div className="included">
              <strong>Selected places</strong>
              <a className="editStops" href={'#city/' + p.city}>
                Edit places
              </a>
              <p>
                Bee will keep these places and suggest more stops to fill your
                days.
              </p>
              {p.stops.map((t) => (
                <div key={t}>
                  {t}
                  <button
                    aria-label={'Remove ' + t}
                    onClick={() =>
                      patch({
                        stops: p.stops.filter((x) => x !== t),
                        excluded: [...(p.excluded ?? []), t],
                      })
                    }
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="part">
          <small>02 — Duration</small>
          <button
            className="calendar"
            aria-label="Choose travel dates"
            onClick={() => {
              setDate(p.start)
              setEnd(p.start ? dayString(p.start, p.days - 1) : '')
              setDialog('dates')
            }}
          >
            <img src="/planner/planCalendar.svg" alt="" />
          </button>
          <h2>How long will you stay?</h2>
          <p>
            {p.start
              ? p.start + ' – ' + dayString(p.start, p.days - 1)
              : 'Enter the number of days or pick dates.'}
          </p>
          <div className="counter">
            <button
              aria-label="Decrease days"
              disabled={p.days <= 1}
              onClick={() => patch({ days: p.days - 1 })}
            >
              −
            </button>
            <span>
              {p.days} <small>{p.days === 1 ? 'day' : 'days'}</small>
            </span>
            <button
              aria-label="Increase days"
              disabled={p.days >= 14}
              onClick={() => patch({ days: p.days + 1 })}
            >
              +
            </button>
          </div>
        </div>
        <div className="part">
          <small>03 — Style</small>
          <h2>How do you like to travel?</h2>
          <div className="chips">
            {styles.map(chip)}
            {p.interests.filter((t) => !styles.includes(t)).map((t) => chip(t))}
            <button className="more" onClick={() => setDialog('more')}>
              ＋　More
            </button>
          </div>
        </div>
        <div className="part">
          <small>
            04 — Name <em>Optional</em>
          </small>
          <h2>Choose a name for the trip</h2>
          <input
            aria-label="Trip name"
            value={p.title}
            placeholder="My trip"
            maxLength={55}
            onChange={(e) => patch({ title: e.target.value })}
          />
          <button
            className="saveDraft"
            disabled={!p.city || city !== p.city}
            onClick={save}
          >
            Save draft
          </button>
        </div>
      </section>
      {footer(
        'Next page  →',
        () => go('travelers'),
        !p.city || city !== p.city,
      )}
      {dialog === 'more' && (
        <Dialog title="More interests" close={dismiss} sheet>
          <h2>More interests</h2>
          <p>Choose as many as you like.</p>
          <div className="chips">{extras.map((t) => chip(t))}</div>
          <button className="primary" onClick={dismiss}>
            Done
          </button>
        </Dialog>
      )}
      {dialog === 'dates' && (
        <Dialog title="Travel dates" close={dismiss} sheet>
          <h2>Travel dates</h2>
          <p>Optional · Up to 14 days</p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              patch({
                start: date,
                days: 1 + (Date.parse(end) - Date.parse(date)) / 86400000,
              })
              dismiss()
            }}
          >
            <label>
              Start date
              <input
                type="date"
                required
                value={date}
                onChange={(e) => {
                  const d = e.target.value
                  setDate(d)
                  if (d) setEnd(dayString(d, p.days - 1))
                }}
              />
            </label>
            <label>
              End date
              <input
                type="date"
                required
                disabled={!date}
                value={end}
                min={date}
                max={date ? dayString(date, 13) : undefined}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                patch({ start: '' })
                dismiss()
              }}
            >
              Clear dates
            </button>
            <button className="primary">Done</button>
          </form>
        </Dialog>
      )}
    </div>
  )
}

export function FriendPicker({
  p,
  removed,
  dismiss,
  invite,
}: {
  p: Plan
  removed: string[]
  dismiss: () => void
  invite: (names: string[]) => void
}) {
  const [chosen, select] = useState<string[]>([])
  const available = Object.keys(friends).filter(
    (n) => !removed.includes(n) && !p.members?.includes(n),
  )
  return (
    <Dialog close={dismiss} title="Invite friends">
      <h2>Invite friends</h2>
      <p>In this demo, friends accept as soon as you invite them.</p>
      <div className="inviteList">
        {available.length === 0 && <p>No other friends to invite.</p>}
        {available.map((name) => (
          <button
            key={name}
            aria-pressed={chosen.includes(name)}
            onClick={() =>
              select((old) =>
                old.includes(name)
                  ? old.filter((n) => n !== name)
                  : [...old, name],
              )
            }
          >
            <b>{name[0]}</b>
            <span>
              {name}
              <small>{friends[name].tags}</small>
            </span>
            <i aria-hidden>{chosen.includes(name) ? '✓' : '+'}</i>
          </button>
        ))}
      </div>
      {available.length > 0 ? (
        <button
          className="primary"
          disabled={!chosen.length}
          onClick={() => {
            invite(chosen)
            dismiss()
          }}
        >
          Invite ({chosen.length})
        </button>
      ) : (
        <button className="primary" onClick={dismiss}>
          Back
        </button>
      )}
    </Dialog>
  )
}
