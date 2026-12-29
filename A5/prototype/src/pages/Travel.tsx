import { HomeLink } from '../components/UI'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { places } from '../data'
import { dayString, rome, type Trip } from '../trips'
import { timeAt } from '../changes'
import { legInfo, visitInfo } from '../travel'
import { DayMap } from './DayMap'
import './travel.css'

const bars = [
  [0, 4],
  [6, 3],
  [12, 3],
  [16, 2],
  [20, 2],
  [25, 1],
  [27, 1],
  [30, 4],
  [37, 3],
  [41, 3],
  [46, 2],
  [51, 2],
  [54, 1],
  [57, 1],
  [61, 4],
  [66, 3],
  [71, 3],
  [77, 2],
  [80, 2],
  [84, 1],
  [88, 1],
  [90, 4],
  [96, 3],
  [102, 3],
  [106, 2],
  [110, 2],
  [115, 1],
  [117, 1],
  [120, 4],
  [127, 3],
  [131, 3],
  [136, 2],
  [141, 2],
  [144, 1],
  [147, 1],
  [151, 4],
  [156, 3],
  [161, 3],
  [167, 2],
  [170, 2],
  [174, 1],
  [178, 1],
  [180, 4],
  [186, 3],
  [192, 3],
  [196, 2],
  [200, 2],
  [205, 1],
  [207, 1],
  [210, 4],
  [217, 3],
  [221, 3],
  [226, 2],
  [231, 2],
  [234, 1],
  [237, 1],
  [241, 4],
  [246, 3],
  [251, 3],
  [257, 2],
  [260, 2],
  [264, 1],
  [268, 1],
  [270, 4],
  [276, 3],
  [282, 3],
]
type Props = { trip: Trip; day: number; index: number; close: () => void }
function SymbolIcon({ name }: { name: string }) {
  return (
    <span className="travelIcon">
      <img src={'/travel/' + name + '.svg'} alt="" />
    </span>
  )
}
function Panel({
  title,
  back,
  children,
}: {
  title: string
  back: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  useEffect(() => {
    ref.current?.scrollTo(0, 0)
  }, [title])
  return (
    <dialog
      className="travelPanel"
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        back()
      }}
    >
      <div>
        <header>
          <button aria-label="Back" onClick={back}>
            <img alt="" src="/travel/Back.svg" />
          </button>
          {title}
          <HomeLink />
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Pass({
  trip,
  day,
  index,
  close,
  write,
}: Props & { write: (t: Trip) => void }) {
  const name = trip.schedule[day][index]
  const { price, summary, booking } = visitInfo(trip, day, index)
  const booked = trip.passes?.[name] === true
  const catalog =
    trip.city === 'Rome'
      ? [...new Set([...rome, ...places.Rome])]
      : places[trip.city]
  const code =
    'PB-' +
    (trip.city === 'Rome' ? 'RM' : trip.city.slice(0, 2).toUpperCase()) +
    '-' +
    (101 + catalog.indexOf(name))
  return (
    <Panel title="Tickets & bookings" back={close}>
      <article className="pass">
        <h2>
          <img src="/travel/Ticket.svg" alt="" />
          {booking ? 'Reservation' : price ? 'Entry ticket' : 'Visit details'}
        </h2>
        <div className="passContent">
          <h1>{name}</h1>
          <div className="passInfo">
            <div>
              <small>Trip day</small>Day {day + 1}
              {trip.start && <small>{dayString(trip.start, day)}</small>}
            </div>
            <div>
              <small>Visit time</small>
              {timeAt(trip, day, index)}
            </div>
            <div>
              <small>Travelers &amp; cost</small>
              {summary}
            </div>
          </div>
          {booked ? (
            <>
              <strong>
                <SymbolIcon name="Check" />
                Confirmed
              </strong>
              <p>
                {booking
                  ? 'Show this reservation at the meeting point.'
                  : 'Show this pass at the entrance.'}
              </p>
              <div className="sampleCode">
                <div aria-hidden="true">
                  {bars.map(([x, w]) => (
                    <i
                      key={x}
                      style={{
                        left: (x / 289) * 100 + '%',
                        width: (w / 289) * 100 + '%',
                      }}
                    />
                  ))}
                </div>
                {code}
                <small>Sample pass · Not valid for entry</small>
              </div>
            </>
          ) : price ? (
            <>
              <strong>Not booked</strong>
              <p>
                Preview a sample pass for this stop. No payment or real
                reservation will be made.
              </p>
              <button
                className="outline"
                onClick={() =>
                  write({
                    ...trip,
                    saved: false,
                    passes: { ...trip.passes, [name]: true },
                  })
                }
              >
                Create sample pass
              </button>
            </>
          ) : (
            <>
              <strong>{price === 0 ? 'Included' : 'No ticket linked'}</strong>
              <p>
                {price === 0
                  ? 'No separate pass is linked to this visit.'
                  : 'Check admission requirements with the venue before your visit.'}
              </p>
            </>
          )}
        </div>
      </article>
      <footer>
        <button className="primary" onClick={close}>
          Back to schedule
        </button>
      </footer>
    </Panel>
  )
}
export function Directions({ trip, day, index, close }: Props) {
  const [target, select] = useState(index + 1),
    [choosing, choose] = useState(false),
    [step, advance] = useState(0)
  const stops = trip.schedule[day],
    from = stops[index],
    to = stops[target]
  const { instruction, label, transit } = legInfo(trip, day, index, target)
  function back() {
    if (choosing) choose(false)
    else if (step) advance(0)
    else close()
  }
  function pick(i: number) {
    if (i !== index) {
      select(i)
      choose(false)
      advance(0)
    }
  }
  return (
    <Panel
      title={
        choosing ? 'Choose destination' : step ? 'On the way' : 'Directions'
      }
      back={back}
    >
      {choosing ? (
        <section className="destinations">
          <small>Starting from</small>
          <h1>{from}</h1>
          <h2>Stops on your itinerary</h2>
          {stops.map((s, i) => (
            <button key={s} disabled={i === index} onClick={() => pick(i)}>
              <SymbolIcon name="Pin" />
              {s}
              <span aria-hidden="true">›</span>
            </button>
          ))}
        </section>
      ) : (
        <>
          <DayMap
            trip={trip}
            day={day}
            route={{ from: index, to: target, pick: step ? undefined : pick }}
          />
          <div className="endpoints">
            <div>
              <small>From</small>
              {from}
            </div>
            <div>
              <small>To</small>
              {to}
            </div>
          </div>
          <div
            className={'journeyInfo' + (step ? ' guiding' : '')}
            aria-live="polite"
          >
            {step > 0 && (
              <div
                className="routeProgress"
                aria-label={'Step ' + step + ' of 3'}
              >
                {[1, 2, 3].map((n) => (
                  <i key={n} className={n <= step ? 'done' : ''} />
                ))}
              </div>
            )}
            <strong>
              <SymbolIcon name={['Arrow', 'Arrow', 'Pin', 'Check'][step]} />
              {
                [
                  label,
                  'Start your route',
                  'Continue to your stop',
                  'You’ve arrived',
                ][step]
              }
            </strong>
            <p>
              {step === 3
                ? to
                : step === 2
                  ? transit
                    ? 'Get off near ' +
                      to +
                      ' and follow the signs to the entrance.'
                    : 'Check the destination pin on the map and follow the signs to the entrance.'
                  : instruction}
            </p>
            {!step && <small>Preview · No live GPS</small>}
          </div>
          {!step && (
            <button
              className="outline changeTarget"
              onClick={() => choose(true)}
            >
              Change destination
            </button>
          )}
        </>
      )}
      <footer>
        {step > 0 && (
          <button
            className="outline"
            onClick={() => (step === 1 ? close() : advance(step - 1))}
          >
            {step === 1 ? 'End route' : 'Previous step'}
          </button>
        )}
        <button
          className="primary"
          onClick={() => (choosing || step === 3 ? close() : advance(step + 1))}
        >
          {choosing
            ? 'Back to schedule'
            : [
                'Start route',
                'Next step',
                'Mark as arrived',
                'Back to schedule',
              ][step]}
        </button>
      </footer>
    </Panel>
  )
}
