import { legEstimate } from './route'
import { timeAt } from './changes'
import { selectForShorterTrip, type Trip } from './trips'
import { attendees, travelers, limitFor, groupTimes } from './group'
import { admission } from './prices'

export function visitInfo(trip: Trip, day: number, index: number) {
  const name = trip.schedule[day][index]
  const { price, currency, euros } = admission(trip.city, name)
  const present =
    trip.party === 'Group' ? attendees(trip, timeAt(trip, day, index)) : [true]
  const names = travelers(trip)
    .filter((_, i) => present[i])
    .map((t) => t.name)
  const shared = names.length > 1
  const people = names.join(' & ') || 'Time needed'
  const cost =
    price === undefined
      ? ''
      : price
        ? currency + price + (shared ? ' each' : '')
        : 'Included'
  return {
    price,
    euros,
    present,
    you: present[0],
    partner: present.slice(1).some(Boolean),
    summary: people + (cost ? ' · ' + cost : ''),
    booking: name === 'Monti food walk',
  }
}
export function legInfo(
  trip: Trip,
  day: number,
  index: number,
  target = index + 1,
) {
  const stops = trip.schedule[day],
    from = stops[index],
    to = stops[target]
  const label = legEstimate(trip, from, to)
  const transit = !label.includes('walk')
  const instruction =
    from === 'Colosseum' && to === 'Roman Forum' && !transit
      ? 'Follow Via dei Fori Imperiali towards the Roman Forum.'
      : transit
        ? 'Take public transport from ' + from + ' towards ' + to + '.'
        : 'Walk from ' + from + ' towards ' + to + '.'
  return { label, transit, instruction }
}

export function dailyBalance(trip: Trip, day: number) {
  const limits = travelers(trip).map((t) => limitFor(t.budget))
  const costs = limits.map(() => 0)
  let unpriced = false,
    unscheduled = false
  trip.schedule[day].forEach((_, i) => {
    const { present, euros } = visitInfo(trip, day, i)
    present.forEach((on, j) => {
      if (on) costs[j] += euros ?? 0
    })
    if (!present.some(Boolean)) unscheduled = true
    if (euros === undefined) unpriced = true
  })
  return {
    costs,
    limits,
    over: costs.some((amount, i) => amount > limits[i]),
    unpriced,
    unscheduled,
  }
}

// When only personal visits remain, use the existing route-aware
// distribution even if their number exceeds the normal daily limit.
function distributeRequired(trip: Trip, days: number) {
  const total = trip.schedule.flat().length
  const base = Math.floor(total / days)
  const schedule = trip.schedule
    .slice(0, days)
    .map((stops) => stops.slice(0, base))
  const pending = trip.schedule.flatMap((stops, i) =>
    i < days ? stops.slice(base) : stops,
  )
  const next = { ...trip, days, schedule }
  function cost(day: number) {
    const { costs, limits } = dailyBalance(next, day)
    const excess = costs.reduce(
      (sum, c, i) => sum + Math.max(0, c - limits[i]),
      0,
    )
    const visits = schedule[day]
    const minutes = visits
      .slice(1)
      .reduce(
        (sum, n, i) => sum + parseInt(legEstimate(next, visits[i], n), 10),
        0,
      )
    return { excess, minutes }
  }
  for (const stop of pending) {
    const shortest = Math.min(...schedule.map((d) => d.length))
    let best = { day: 0, index: 0, excess: Infinity, minutes: Infinity }
    schedule.forEach((visits, day) => {
      if (visits.length !== shortest) return
      const before = cost(day)
      for (let index = visits.length; index >= 0; index--) {
        visits.splice(index, 0, stop)
        const after = cost(day)
        visits.splice(index, 1)
        const excess = after.excess - before.excess
        const minutes = after.minutes - before.minutes
        if (
          excess < best.excess ||
          (excess === best.excess && minutes < best.minutes)
        )
          best = { day, index, excess, minutes }
      }
    })
    schedule[best.day].splice(best.index, 0, stop)
  }
  return schedule
}
export function shortenTrip(
  trip: Trip,
  days: number,
  choices?: ReadonlySet<string>,
) {
  const selection = selectForShorterTrip(trip, days)
  // Manual changes are exact. Never replace a deselected visit with a different one.
  const mustKeep = new Set([...selection.required, ...(choices ?? [])])
  const schedule =
    choices || selection.schedule.flat().every((n) => mustKeep.has(n))
      ? distributeRequired(
          {
            ...trip,
            schedule: trip.schedule.map((d) =>
              d.filter((n) => mustKeep.has(n)),
            ),
          },
          days,
        )
      : selection.schedule
  const next = { ...trip, days, schedule }
  const total = schedule.flat().length
  const capacity =
    trip.party === 'Group'
      ? Math.min(3, groupTimes(trip, 3).length)
      : trip.availability === 'All day'
        ? 3
        : 2
  const balances = schedule.map((_, day) => dailyBalance(next, day))
  return {
    schedule,
    total,
    removed: choices
      ? trip.schedule.flat().filter((n) => !mustKeep.has(n))
      : selection.removed,
    required: selection.required,
    busy:
      schedule.some((d) => d.length > capacity) ||
      balances.some((b) => b.unscheduled),
    over: balances.some((b) => b.over),
  }
}
