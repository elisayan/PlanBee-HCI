import { romeVisits } from '../romeVisits'
import { communityStop, duration } from '../community'
import { AddPlace, Invite, Optimize, TripLength, lengthText } from './TripTools'
import { useState, useEffect, type ReactNode } from 'react'
import { interests, type Crop } from '../data'
import { DayMap } from './DayMap'
import { Pass, Directions } from './Travel'
import { goBack } from '../navigation'
import { travelers, travelerCount } from '../group'
import { dailyBalance, visitInfo, legInfo } from '../travel'
import { HomeLink, Photo } from '../components/UI'
import { dayString, titleOf, personalAddition, type Trip } from '../trips'
import { Changes } from './Changes'
import { timeAt, describe, currentChange } from '../changes'
import { Dialog, Members } from './Planner'

const noticeDuration = 10_000

function useNotice(createdAt?: number) {
  const [expired, setExpired] = useState<number>()
  useEffect(() => {
    if (createdAt === undefined) return
    const remaining = createdAt + noticeDuration - Date.now()
    if (remaining <= 0) return
    const timer = window.setTimeout(() => setExpired(createdAt), remaining)
    return () => window.clearTimeout(timer)
  }, [createdAt])
  return (
    createdAt !== undefined &&
    expired !== createdAt &&
    Date.now() < createdAt + noticeDuration
  )
}

function Budget({ trip, day }: { trip: Trip; day: number }) {
  const { costs, limits, over, unpriced, unscheduled } = dailyBalance(trip, day)
  return (
    <div className="dailyBudget">
      <strong>Estimated visit costs</strong>
      <div>
        {travelers(trip).map(({ name }, i) => (
          <span key={name}>
            {name} · €{costs[i]}
            {Number.isFinite(limits[i]) ? ' / €' + limits[i] : ''}
          </span>
        ))}
      </div>
      {trip.city === 'London' && <small>Sample conversion · £1 ≈ €1.20</small>}
      {unpriced && <small>Excludes stops without a listed price.</small>}
      {over && (
        <small role="alert">
          Over daily budget.{' '}
          {trip.days > 1
            ? 'Move a stop to another day or find an alternative.'
            : 'Remove a stop or find an alternative.'}
        </small>
      )}
      {unscheduled && (
        <small role="alert">
          Some stops need a time.{' '}
          {trip.days > 1
            ? 'Move a stop to another day.'
            : 'Review the number of stops.'}
        </small>
      )}
    </div>
  )
}
export function Itinerary({
  trip,
  write,
  startDay = 0,
  fromHistory = false,
  favorites = [],
  removed = [],
  commit,
  preview,
}: {
  favorites?: string[]
  removed?: string[]
  preview?: { author: string; heart: ReactNode; copy: () => void }
  startDay?: number
  fromHistory?: boolean
  trip: Trip
  commit?: (t: Trip) => void
  write: (t: Trip) => void
}) {
  const [day, setDay] = useState(trip.schedule[startDay] ? startDay : 0),
    [showPrefs, show] = useState(false),
    [members, setMembers] = useState(false),
    [edit, setEdit] = useState(false),
    [dialog, setDialog] = useState(''),
    [selected, setSelected] = useState(0)
  const stops = trip.schedule[day],
    stop = stops[selected]
  const showChange = useNotice(trip.lastChange?.createdAt)
  const [collapsedVote, collapseVote] = useState<Trip['vote']>()
  useEffect(() => {
    if (!trip.vote || members || dialog) return
    const timer = window.setTimeout(
      () => collapseVote(trip.vote),
      noticeDuration,
    )
    return () => window.clearTimeout(timer)
  }, [trip.vote, members, dialog])
  useEffect(() => {
    if (dialog !== 'Itinerary saved') return
    const timer = window.setTimeout(() => setDialog(''), noticeDuration)
    return () => window.clearTimeout(timer)
  }, [dialog])
  function undoChange() {
    const last = trip.lastChange
    if (!last) return
    write({
      ...trip,
      schedule: last.schedule,
      adjustments: last.adjustments,
      saved: false,
      lastChange: undefined,
    })
    chooseDay(last.day)
  }
  function chooseDay(i: number) {
    setDay(i)
    if (!preview)
      history.replaceState(
        history.state,
        '',
        '#itinerary/' + trip.id + '/' + i + (fromHistory ? '/history' : ''),
      )
  }
  function resize(schedule: string[][], kept: string[], excluded: string[]) {
    const days = schedule.length
    const longer = days > trip.days
    const added = schedule.slice(trip.days).flat()
    write({
      ...trip,
      days,
      schedule,
      stops: [...new Set([...trip.stops, ...kept])],
      excluded: [...new Set([...(trip.excluded ?? []), ...excluded])].filter(
        (n) => !kept.includes(n),
      ),
      beePicks: longer
        ? [...new Set([...(trip.beePicks ?? []), ...added])]
        : trip.beePicks?.filter(
            (n) => !kept.includes(n) && schedule.some((d) => d.includes(n)),
          ),
      saved: false,
      vote: longer ? trip.vote : undefined,
      lastChange: undefined,
    })
    chooseDay(longer ? trip.days : Math.min(day, days - 1))
    setMembers(false)
    setEdit(false)
    close()
    requestAnimationFrame(() =>
      document
        .querySelector('.itinerary .days [aria-pressed=true]')
        ?.scrollIntoView({ block: 'nearest', inline: 'center' }),
    )
  }
  function close() {
    setDialog('')
  }
  function updateSchedule(schedule: string[][], addition?: string) {
    const kept = new Set(schedule.flat())
    const removed = trip.schedule.flat().filter((n) => !kept.has(n))
    const updated = {
      ...trip,
      ...(addition ? personalAddition(trip, addition) : {}),
      schedule,
      excluded: [...new Set([...(trip.excluded ?? []), ...removed])],
      saved: false,
      lastChange: undefined,
    }
    if (updated.vote && !currentChange(updated, updated.vote))
      updated.vote = undefined
    write(updated)
  }
  function change(index: number, dest: number, addition?: string) {
    const next = trip.schedule.map((d) => [...d])
    const item = addition || next[day].splice(index, 1)[0]
    if (dest >= 0) next[dest].push(item)
    updateSchedule(next, addition)
    close()
  }
  function reorder(i: number, by: number) {
    const next = trip.schedule.map((d) => [...d])
    next[day].splice(i + by, 0, next[day].splice(i, 1)[0])
    updateSchedule(next)
  }
  function details(i: number, mode: string) {
    setSelected(i)
    setDialog(mode)
  }
  return (
    <div className={preview ? 'itinerary previewTrip' : 'itinerary'}>
      <div className="tripTitle">
        <button
          aria-label={fromHistory ? 'Back to trip history' : 'Back'}
          onClick={goBack}
        >
          ‹
        </button>
        <div>
          <h1>{titleOf(trip)}</h1>
          {preview ? (
            <small>
              By {preview.author} · {lengthText(trip.days)}
            </small>
          ) : (
            <button
              className="lengthButton"
              aria-label="Change trip length"
              onClick={() => setDialog('length')}
            >
              {lengthText(trip.days)} ⌄
            </button>
          )}
        </div>
        {preview ? (
          preview.heart
        ) : (
          <a href={'#bee/' + trip.id + '/' + day} aria-label="Bee Assistant">
            <img src="/figma/chatBeeAssistantGlasses.svg" alt="" />
          </a>
        )}
        <HomeLink />
      </div>
      <DayMap trip={trip} day={day} />
      <div className="switch">
        <button aria-pressed={!members} onClick={() => setMembers(false)}>
          Schedule
        </button>
        {!preview && (
          <button aria-pressed={members} onClick={() => setMembers(true)}>
            Group members
          </button>
        )}
      </div>
      {members ? (
        <>
          <section className="memberSection">
            <div className="memberHeading">
              <h2>{travelerCount(trip)}</h2>
              <button
                className="outline"
                aria-expanded={showPrefs}
                onClick={() => show(!showPrefs)}
              >
                {showPrefs ? 'Hide preferences' : 'View preferences'}
              </button>
            </div>
            <Members p={trip} compact={!showPrefs} />
            <button className="outline" onClick={() => setDialog('invite')}>
              ＋ Invite travelers
            </button>
            {trip.code && <p>Trip code · {trip.code}</p>}
          </section>
          <footer className="nextBar">
            <button className="primary" onClick={() => setMembers(false)}>
              Back to schedule
            </button>
          </footer>
        </>
      ) : (
        <>
          <div className="days">
            {trip.schedule.map((_, i) => (
              <button
                key={i}
                aria-pressed={day === i}
                onClick={() => {
                  chooseDay(i)
                }}
              >
                Day {i + 1}
              </button>
            ))}
          </div>
          {!preview && stops.length > 1 && (
            <button
              className="optimizeButton"
              onClick={() => setDialog('optimize')}
            >
              <img alt="" src="/figma/chatBeeAssistantGlasses.svg" />
              Optimize route with Bee
            </button>
          )}
          {trip.start && (
            <p className="dayDate">{dayString(trip.start, day)}</p>
          )}
          {trip.party === 'Group' && stops.length > 0 && (
            <Budget trip={trip} day={day} />
          )}
          {trip.vote && (
            <a
              className={
                collapsedVote === trip.vote ? 'scheduleLink' : 'tripNotice'
              }
              href={
                '#vote/' +
                trip.id +
                '/' +
                trip.vote.day +
                '/' +
                trip.schedule[trip.vote.day].indexOf(trip.vote.source)
              }
            >
              {collapsedVote === trip.vote ? (
                'Review group vote'
              ) : (
                <>
                  Vote pending · {describe(trip.vote)} <b>Review</b>
                </>
              )}
            </a>
          )}
          {trip.lastChange &&
            (showChange ? (
              <div role="status" className="tripNotice">
                {trip.lastChange.text}
                <button onClick={undoChange}>Undo</button>
              </div>
            ) : (
              edit && (
                <button className="scheduleLink" onClick={undoChange}>
                  Undo last change
                </button>
              )
            ))}
          <div className="timeline" role="region" aria-label="Schedule">
            {!stops.length && (
              <p>Free day. Add a place or move a visit from another day.</p>
            )}
            {stops.map((t, i) => {
              const visit = trip.city === 'Rome' ? romeVisits[t] : undefined
              const item = communityStop(trip.city, t)
              const minutes = visit?.minutes ?? item?.minutes ?? 60
              const crop: Crop | undefined =
                item?.crop ??
                (t === 'Roman Forum'
                  ? [2424.24, -75, -485.98]
                  : interests.find((x) => x.places.includes(t))?.crop)
              const { price, summary, booking } = visitInfo(trip, day, i)
              const adjustment = trip.adjustments?.[t]
              const { transit: byBus, label } = legInfo(trip, day, i)
              return (
                <div key={t} id={'visit-' + i} className="visit">
                  <div>
                    <time>{timeAt(trip, day, i)}</time>
                    {edit && trip.days > 1 && (
                      <button
                        className="move"
                        onClick={() => details(i, 'Change day')}
                      >
                        Change day
                      </button>
                    )}
                  </div>
                  <div>
                    {adjustment?.rest && (
                      <small className="restNote">
                        30 min break before this visit
                      </small>
                    )}
                    <div className="visitCard">
                      {visit?.photo ? (
                        <img
                          className="crop"
                          style={{ objectFit: 'cover' }}
                          alt=""
                          src={'/rome/' + visit.photo + '.jpg'}
                        />
                      ) : crop ? (
                        <Photo crop={crop} />
                      ) : (
                        <b className="marker">{i + 1}</b>
                      )}
                      <div>
                        {trip.beePicks &&
                          (trip.stops.includes(t) ||
                            trip.beePicks.includes(t)) && (
                            <small className="pickSource">
                              {trip.stops.includes(t)
                                ? 'Your pick'
                                : 'Bee pick'}
                            </small>
                          )}
                        <strong>{t}</strong>
                        <small>
                          {duration(
                            Math.max(
                              15,
                              minutes - (adjustment?.shorten ? 30 : 0),
                            ),
                          )}
                        </small>
                        <small>
                          {preview
                            ? 'Stop ' +
                              (i + 1) +
                              ' · ' +
                              (price ? summary.split(' · ').at(-1) : 'Free')
                            : summary}
                        </small>
                      </div>
                      {!preview && (
                        <button
                          aria-label={'Tickets & bookings for ' + t}
                          onClick={() => details(i, 'Visit details')}
                        >
                          {price ? (
                            <img
                              alt=""
                              src={
                                booking
                                  ? '/planner/walkBook.svg'
                                  : '/planner/stopTicket.svg'
                              }
                            />
                          ) : (
                            'ⓘ'
                          )}
                        </button>
                      )}
                    </div>
                    {edit && (
                      <div className="actions">
                        <button
                          aria-label={'Ask Bee about ' + t}
                          className="regenerate"
                          onClick={() => details(i, 'Bee')}
                        >
                          ↻
                        </button>
                        <button
                          aria-label={'Move up ' + t}
                          disabled={!i}
                          onClick={() => reorder(i, -1)}
                        >
                          ↑
                        </button>
                        <button
                          aria-label={'Move down ' + t}
                          disabled={i === stops.length - 1}
                          onClick={() => reorder(i, 1)}
                        >
                          ↓
                        </button>
                        <button onClick={() => details(i, 'Remove visit')}>
                          Remove
                        </button>
                      </div>
                    )}
                    {i < stops.length - 1 && (
                      <button
                        className="leg"
                        aria-label={
                          'Directions from ' + t + ' to ' + stops[i + 1]
                        }
                        onClick={() => details(i, 'Directions')}
                      >
                        <img
                          alt=""
                          src={
                            byBus
                              ? '/planner/forumBus.svg'
                              : '/planner/stopWalkingPerson.svg'
                          }
                        />
                        {label} <img alt="" src="/planner/stopArrow.svg" />{' '}
                        Directions
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
            {!preview && (
              <button
                className="outline"
                onClick={() => setDialog('Add a place')}
              >
                ＋ Add a place
              </button>
            )}
          </div>
          {preview ? (
            <footer className="nextBar">
              <button className="primary" onClick={preview.copy}>
                Copy &amp; edit itinerary →
              </button>
            </footer>
          ) : (
            <footer className="nextBar tripActions">
              <button onClick={() => setEdit(!edit)}>
                {edit ? 'Done' : 'Edit'}
              </button>
              <a href={'#alternatives/' + trip.id + '/' + day}>
                Find alternatives
              </a>
              <button
                onClick={() => {
                  commit?.(trip)
                  setDialog('Itinerary saved')
                }}
              >
                {trip.saved ? 'Saved' : 'Save'}
              </button>
            </footer>
          )}
        </>
      )}
      {dialog === 'Bee' && (
        <Changes
          compact
          screen="bee"
          trip={trip}
          write={write}
          journeys={[trip]}
          initialDay={day}
          initialIndex={selected}
          back={close}
        />
      )}
      {dialog === 'Directions' && (
        <Directions trip={trip} day={day} index={selected} close={close} />
      )}
      {dialog === 'Visit details' && (
        <Pass
          trip={trip}
          day={day}
          index={selected}
          close={close}
          write={write}
        />
      )}
      {dialog === 'invite' && (
        <Invite trip={trip} write={write} close={close} removed={removed} />
      )}
      {dialog === 'length' && (
        <TripLength trip={trip} close={close} apply={resize} />
      )}
      {dialog === 'optimize' && (
        <Optimize trip={trip} day={day} close={close} write={write} />
      )}
      {dialog === 'Add a place' && (
        <AddPlace
          trip={trip}
          day={day}
          close={close}
          favorites={favorites}
          add={(n) => change(-1, day, n)}
        />
      )}
      {dialog &&
        ![
          'invite',
          'length',
          'optimize',
          'Add a place',
          'Bee',
          'Directions',
          'Visit details',
        ].includes(dialog) && (
          <Dialog title={dialog} close={close} sheet>
            <h2>{dialog}</h2>
            {dialog === 'Remove visit' && (
              <button className="outline" onClick={() => change(selected, -1)}>
                Remove {stop}?
              </button>
            )}
            {dialog === 'Change day' &&
              trip.schedule.map(
                (_, i) =>
                  i !== day && (
                    <button
                      className="outline"
                      key={i}
                      onClick={() => change(selected, i)}
                    >
                      Day {i + 1}
                    </button>
                  ),
              )}
            {dialog === 'Itinerary saved' ? (
              <a className="primary" href="#trips">
                View my trips
              </a>
            ) : (
              <button className="primary" onClick={close}>
                Back to schedule
              </button>
            )}
          </Dialog>
        )}
    </div>
  )
}
