import { Header, HomeLink } from '../components/UI'
import { travelers } from '../group'
import { goBack } from '../navigation'
import { useEffect, useRef, useState } from 'react'
import {
  illustrations,
  reasons,
  issueFor,
  suggestions,
  describe,
  applyChange,
  currentChange,
  timeAt,
  type Change,
  type Issue,
} from '../changes'
import { titleOf, type Trip } from '../trips'
import { Dialog } from './Planner'
import './changes.css'

function changeReply(choice: Change) {
  const summary = describe(choice) + '.'
  return choice.detail.includes(choice.target)
    ? summary
    : summary + ' ' + choice.detail
}

function Artwork({ issue }: { issue: Issue }) {
  return (
    <span aria-hidden className="artwork">
      {illustrations[issue].map(([file, inset, adjust]) => (
        <span key={file} style={{ inset }}>
          <span style={{ inset: adjust }}>
            <img src={'/changes/' + file + '.svg'} alt="" />
          </span>
        </span>
      ))}
    </span>
  )
}
const bee = (
  <img className="helperBee" src="/changes/BeeAssistantGlasses.svg" alt="" />
)
export function Changes({
  trip,
  write,
  initialDay,
  initialIndex,
  screen,
  journeys,
  compact = false,
  back,
}: {
  trip: Trip
  write: (t: Trip) => void
  initialDay: number
  initialIndex: number
  screen: 'alternatives' | 'bee' | 'vote'
  journeys: Trip[]
  compact?: boolean
  back?: () => void
}) {
  const defaultDay = trip.schedule[initialDay]?.length
    ? initialDay
    : Math.max(
        0,
        trip.schedule.findIndex((d) => d.length),
      )
  const [day, setDay] = useState(defaultDay),
    [index, setIndex] = useState(
      trip.schedule[defaultDay][initialIndex] ? initialIndex : 0,
    )
  const [panel, displayPanel] = useState<'alternatives' | 'bee' | 'options'>(
    screen === 'alternatives' ? 'alternatives' : 'bee',
  )
  const trail = useRef<(typeof panel)[]>([])
  function setPanel(next: typeof panel) {
    if (next !== panel) {
      trail.current.push(panel)
      displayPanel(next)
    }
  }
  function previous() {
    const prior = trail.current.pop()
    if (prior) displayPanel(prior)
    else if (back) back()
    else goBack()
  }
  const [issue, setIssue] = useState<Issue>('Weather'),
    [proposal, propose] = useState<Change | undefined>(
      screen === 'vote' ? trip.vote : undefined,
    )
  const [expanded, expand] = useState(!compact),
    [vote, showVote] = useState(screen === 'vote' && !!trip.vote)
  const [messages, setMessages] = useState<string[]>([]),
    [error, setError] = useState('')
  const log = useRef<HTMLDivElement>(null)
  const stop = trip.schedule[day][index],
    others = travelers(trip).slice(1),
    companion = others.map((t) => t.name).join(', '),
    group = others.length > 0
  const choices = suggestions(trip, day, index, issue)
  const demo = trip.id === 'example'
  const url = '#itinerary/' + trip.id + '/' + day
  function exit() {
    if (back) back()
    else
      location.hash =
        demo && !journeys.some((t) => t.id === trip.id) ? 'home' : url
  }
  function reset() {
    propose(undefined)
    setMessages([])
    setError('')
  }
  function showOptions(t: Issue) {
    reset()
    setIssue(t)
    setPanel(t === 'Other' ? 'bee' : 'options')
  }
  function ask(text: string, choice?: Change) {
    if (!text.trim()) return
    let reply = '',
      match = issueFor(text)
    if (choice) {
      reply = changeReply(choice)
    } else if (/schedule|today|itinerary|programma/i.test(text)) {
      reply = trip.schedule[day]
        .map((s, i) => timeAt(trip, day, i) + ' · ' + s)
        .join('\n')
    } else if (/who|friends|traveling|group|chi viaggia/i.test(text))
      reply = group
        ? 'You’re traveling with ' + companion + '.'
        : trip.party === 'Group'
          ? 'Only you have joined so far.'
          : 'This is a solo trip.'
    else if (/backup|alternative|options/i.test(text)) {
      setPanel('alternatives')
      return
    } else if (match) {
      setIssue(match)
      const matches = suggestions(trip, day, index, match)
      choice =
        matches.find(
          (c) => c !== undefined && c.action === 'skip' && /skip/i.test(text),
        ) ??
        matches.find((c) => c.action === 'bus' && /walk less/i.test(text)) ??
        matches[0]
      reply = choice ? changeReply(choice) : 'Try a different change.'
    } else
      reply =
        'I can help with weather, delays, tiredness, budget, closures or crowds. Which fits your situation?'
    propose(choice)
    setPanel('bee')
    setMessages((old) => [...old, text, reply])
    expand(true)
  }
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [messages, panel])
  function apply(c: Change) {
    if (!currentChange(trip, c)) {
      setError('This stop has changed. Choose a new suggestion.')
      showVote(false)
      return
    }
    write(applyChange(trip, c))
    if (back) back()
    else location.replace('#itinerary/' + trip.id + '/' + c.day)
  }
  function requestChange(c: Change) {
    if (!group) {
      apply(c)
      return
    }
    if (!trip.vote) write({ ...trip, vote: c })
    showVote(true)
  }
  function reject(again: boolean) {
    write({ ...trip, vote: undefined })
    showVote(false)
    if (again) {
      reset()
      setPanel('alternatives')
      expand(true)
    } else if (back) back()
    else location.replace(url)
  }
  function tripLabel(t: Trip) {
    const title = titleOf(t)
    const length = t.days + (t.days === 1 ? ' day' : ' days')
    const label = title + ' · ' + length
    const peers = journeys.filter(
      (other) => titleOf(other) === title && other.days === t.days,
    )
    return peers.length > 1
      ? label + ' · ' + (peers.findIndex((other) => other.id === t.id) + 1)
      : label
  }
  const context = (
    <div className="changeContext">
      {journeys.length > 1 && (
        <select
          aria-label="Trip"
          value={trip.id}
          onChange={(e) =>
            (location.hash =
              screen === 'alternatives'
                ? 'alternatives/' + e.target.value
                : 'bee/' + e.target.value)
          }
        >
          {journeys.map((t) => (
            <option value={t.id} key={t.id}>
              {tripLabel(t)}
            </option>
          ))}
        </select>
      )}
      <select
        aria-label="Activity to change"
        value={day + '-' + index}
        onChange={(e) => {
          const [d, i] = e.target.value.split('-').map(Number)
          setDay(d)
          setIndex(i)
          reset()
        }}
      >
        {trip.schedule.flatMap((d, j) =>
          d.map((s, i) => (
            <option value={j + '-' + i} key={j + '-' + i}>
              Day {j + 1} · {timeAt(trip, j, i)} · {s}
            </option>
          )),
        )}
      </select>
    </div>
  )
  const candidate = trip.vote ?? proposal
  const modal = vote && candidate && (
    <Dialog title="Vote on this change" close={() => showVote(false)}>
      <div className="ballot">
        <img src="/changes/votePlanBee.svg" alt="" />
        <h2>Vote on this change</h2>
        <p>Everyone needs to agree.</p>
        <div className="proposal">
          <small>
            Day {candidate.day + 1} · {titleOf(trip)}
          </small>
          <strong>{describe(candidate)}</strong>
        </div>
        <div className="voteLine">
          {companion} voted yes{' '}
          <small>
            {others.length} of {others.length + 1} votes
          </small>
        </div>
        <small>Simulated companion vote</small>
        {currentChange(trip, candidate) ? (
          <button className="primary" onClick={() => apply(candidate)}>
            Approve change
          </button>
        ) : (
          <p>The original visit has changed. Start a new vote.</p>
        )}
        <div className="split">
          <button onClick={() => reject(false)}>Keep original</button>
          <button onClick={() => reject(true)}>Suggest another</button>
        </div>
      </div>
    </Dialog>
  )
  const toolbar = (
    <Header
      title={panel === 'options' ? issue : 'Find alternatives'}
      onBack={previous}
    />
  )
  if (!stop)
    return (
      <div className="changes">
        {toolbar}
        <section>
          <h2>No visits to change</h2>
          <p>Add a place to your schedule first.</p>
          <button className="primary" onClick={exit}>
            Back to schedule
          </button>
        </section>
      </div>
    )
  const chat = (
    <div className="chat changeChat">
      <div className="assistantTitle">
        {bee}
        <strong>Bee Assistant</strong>
        {!expanded && <button onClick={() => expand(true)}>Expand</button>}
        <button aria-label="Close assistant" onClick={previous}>
          ×
        </button>
        {expanded && <HomeLink />}
      </div>
      {expanded && context}
      <div className="messages" ref={log} aria-live="polite">
        <p>
          {compact || screen !== 'bee' || messages.length
            ? 'What would you like to change about this activity?'
            : 'Hi, I’m Bee! Ask me about your trip or tell me what you’d like to change.'}
        </p>
        {!messages.length && (
          <div className="quickPrompts">
            {(!compact && screen === 'bee'
              ? [
                  'What’s on my schedule?',
                  'Find a backup plan',
                  'Who’s traveling with me?',
                  'Something indoors',
                ]
              : ['Something indoors', 'More options']
            ).map((t) => (
              <button key={t} onClick={() => ask(t)}>
                {t}
              </button>
            ))}
            <button onClick={exit}>Show the full schedule</button>
          </div>
        )}
        {!expanded && <small>Editing · {stop}</small>}
        {messages.map((t, i) => (
          <p key={i} className={i % 2 ? 'reply' : 'question'}>
            {t}
          </p>
        ))}
        {proposal && !trip.vote && (
          <div className="beeActions">
            <button className="primary" onClick={() => requestChange(proposal)}>
              {group ? 'Put it to a vote' : 'Apply change'}
            </button>
            <button onClick={() => showOptions(issue)}>
              See other options
            </button>
          </div>
        )}
        {trip.vote && (
          <button onClick={() => showVote(true)}>Resume group vote</button>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          ask(String(new FormData(e.currentTarget).get('request')))
          e.currentTarget.reset()
        }}
      >
        <button
          type="button"
          aria-label="Browse alternatives"
          onClick={() => {
            expand(true)
            setPanel('alternatives')
          }}
        >
          +
        </button>
        <input
          name="request"
          aria-label="Message"
          placeholder="Ask for a change…"
          required
        />
        <button aria-label="Send">↑</button>
      </form>
    </div>
  )
  if (!expanded && panel === 'bee')
    return (
      <Dialog title="Bee Assistant" close={exit}>
        {chat}
      </Dialog>
    )
  return (
    <div className={'changes ' + (compact ? 'fullChange' : '')}>
      {modal}
      {panel === 'bee' ? (
        chat
      ) : (
        <>
          {toolbar}
          <section key={panel}>
            <h2>
              {bee}
              {panel === 'alternatives'
                ? 'What’s going wrong?'
                : 'Two ways to adjust'}
            </h2>
            {demo && <small>Rome · Demo trip</small>}
            {context}
            {panel === 'alternatives' ? (
              <div className="problemGrid">
                {(Object.keys(reasons) as Issue[]).map((t) => (
                  <button key={t} onClick={() => showOptions(t)}>
                    <Artwork issue={t} />
                    <strong>{t}</strong>
                    <small>{reasons[t]}</small>
                  </button>
                ))}
              </div>
            ) : (
              <>
                <small className="suggestLabel">
                  {trip.city}　 /　 Suggestions
                </small>
                {choices.map((c) => (
                  <div key={c.heading} className="suggestion">
                    <strong>{c.heading}</strong>
                    <p>{c.detail}</p>
                    <button onClick={() => ask(c.heading, c)}>
                      Discuss with Bee　→
                    </button>
                  </div>
                ))}
              </>
            )}
          </section>
          <footer className="nextBar">
            <button
              className={panel === 'options' ? 'outline' : 'primary'}
              onClick={exit}
            >
              {demo && !journeys.length ? 'Back to home' : 'Back to schedule'}
            </button>
          </footer>
        </>
      )}
    </div>
  )
}
