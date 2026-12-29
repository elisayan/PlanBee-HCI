import { admission } from './prices'
import { type Route } from './community'
import { buildGroup, travelers, limitFor } from './group'
import { results } from './catalog'
import { places, interests, extras } from './data'
export type Plan = {
  community?: boolean
  id: string
  city: string
  days: number
  start: string
  title: string
  interests: string[]
  stops: string[]
  excluded?: string[]
  party: '' | 'Solo' | 'Group'
  budget: string
  availability: string
  priority: string
  code: string
  members?: string[]
  joined: boolean
  organizerId?: string
  host?: { budget: string; availability: string; priority: string }
}
type Adjustments = Record<
  string,
  { rest?: boolean; shorten?: boolean; bus?: string }
>
export type Trip = Plan & {
  beePicks?: string[]
  passes?: Record<string, boolean>
  schedule: string[][]
  saved: boolean
  vote?: import('./changes').Change
  adjustments?: Adjustments
  lastChange?: {
    createdAt?: number
    text: string
    day: number
    schedule: string[][]
    adjustments?: Adjustments
    saved: boolean
  }
}
export function fresh(): Plan {
  return {
    id: crypto.randomUUID(),
    city: '',
    days: 1,
    start: '',
    title: '',
    interests: [],
    stops: [],
    party: '',
    budget: '€40–80',
    availability: 'All day',
    priority: 'Culture',
    code: '',
    joined: false,
    members: [],
  }
}
export const summary = (p: Plan) =>
  p.city + ' · ' + p.days + (p.days === 1 ? ' day' : ' days')
export const titleOf = (p: Plan) =>
  (p.id === 'example' ? 'Rome with friends · Demo' : p.title.trim()) ||
  p.city + (p.party === 'Group' ? ' with friends' : ' getaway')
export function dayString(start: string, offset: number) {
  const date = new Date(start + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}
const otherCities: Record<string, string> = {
  'Hyde Park': 'London',
  'Rialto Bridge': 'Venice',
  'Monti food walk': 'Rome',
  'Mercato Centrale': 'Florence',
  'Caffè Florian': 'Venice',
  'Caffè Gilli': 'Florence',
  'Caffè Gambrinus': 'Naples',
  'Oxford Street': 'London',
  'Via del Corso': 'Rome',
  Soho: 'London',
}
export function cityFor(stop: string) {
  return (
    Object.keys(places).find((c) => places[c].includes(stop)) ||
    otherCities[stop]
  )
}
export const rome = [
  'Colosseum',
  'Roman Forum',
  'Monti food walk',
  'Vatican Museums',
  'St. Peter’s Basilica',
  'Castel Sant’Angelo',
  'Villa Borghese',
  'Spanish Steps',
  'Trevi Fountain',
  'Campo de’ Fiori',
  'Piazza Navona',
  'Pantheon',
  'Trastevere',
  'Botanical Garden',
  'Janiculum Hill',
]
const tags: Record<string, string[]> = {
  Culture: ['Museums', 'Landmarks'],
  Outdoors: ['Outdoor'],
  Relax: ['Cafés', 'Outdoor'],
  Nature: ['Outdoor'],
  History: ['Landmarks'],
  Art: ['Museums'],
  Photography: ['Photo Spots'],
  Architecture: ['Landmarks'],
  'Local markets': ['Food'],
  Hiking: ['Outdoor'],
}
function matching(cityName: string, preferences: string[]) {
  const wanted = new Set(preferences.flatMap((t) => [t, ...(tags[t] ?? [])]))
  const preferred = interests
    .filter((t) => wanted.has(t.name))
    .flatMap((t) => t.places)
    .filter((t) => cityFor(t) === cityName)
  for (const tag of wanted) {
    for (const [city, place] of results[
      tag === 'Photo Spots' ? 'Photo spots' : tag
    ] ?? []) {
      if (city === cityName) preferred.push(place)
    }
  }
  return [...new Set(preferred)]
}
export function generate(p: Plan, organizer?: Trip): Trip {
  if (
    p.joined &&
    organizer &&
    organizer.id === p.organizerId &&
    organizer.code === p.code
  ) {
    // Joining shares the host's route, not their personal passes or undo history.
    return {
      ...p,
      city: organizer.city,
      start: organizer.start,
      days: organizer.days,
      schedule: organizer.schedule.map((day) => [...day]),
      beePicks: organizer.beePicks,
      adjustments: organizer.adjustments,
      stops: organizer.stops,
      excluded: organizer.excluded,
      saved: false,
    }
  }
  return planTrip(p, false)
}

export function additionalDays(trip: Trip, days: number): string[][] {
  if (days <= trip.days) return []
  // Plan only the extension. Existing visits, including manual edits, are off limits.
  const excluded = [
    ...new Set([
      ...(trip.excluded ?? []),
      ...trip.schedule.flat(),
      ...trip.stops,
    ]),
  ]
  return planTrip(
    { ...trip, days: days - trip.days, stops: [], excluded },
    true,
  ).schedule
}

function tripPriorities(p: Plan) {
  return travelers(p).map(({ priority: preference }) => {
    if (p.party !== 'Group') return []
    const list = matching(p.city, [preference])
    if (p.city === 'Rome') {
      if (preference === 'Culture')
        list.push('Roman Forum', 'Vatican Museums', 'Pantheon')
      if (preference === 'Food') list.push('Campo de’ Fiori')
      if (preference === 'Outdoors')
        list.push('Botanical Garden', 'Janiculum Hill')
      if (preference === 'Relax') list.push('Piazza Navona', 'Botanical Garden')
    }
    return list
  })
}

// Only recorded Bee suggestions can be dropped. Older trips may have
// unlabelled personal additions, so an unknown source is kept.
export function selectForShorterTrip(trip: Trip, days: number) {
  const pool = [...new Set(trip.schedule.flat())]
  const required = pool.filter(
    (n) =>
      trip.stops.includes(n) || !trip.beePicks?.includes(n) || trip.passes?.[n],
  )
  const plan = { ...trip, days, stops: required }
  const schedule = buildGroup(
    plan,
    pool,
    tripPriorities(plan),
    matching(plan.city, plan.interests),
    true,
  )
  const retained = new Set(schedule.flat())
  return { schedule, removed: pool.filter((n) => !retained.has(n)), required }
}

export function personalAddition(trip: Trip, name: string) {
  return {
    stops: [...new Set([...trip.stops, name])],
    beePicks: (trip.beePicks ?? []).filter((n) => n !== name),
  }
}

function planTrip(p: Plan, extension: boolean): Trip {
  const catalog = p.city === 'Rome' ? rome : places[p.city]
  const eligible = (name: string) => !p.excluded?.includes(name)
  const preferred = matching(p.city, p.interests).filter(eligible)
  if (extension || p.party === 'Group' || p.stops.length) {
    const priorities = tripPriorities(p)
    const candidates = [...priorities.flat(), ...preferred, ...catalog]
    if (extension || p.stops.length)
      candidates.push(...Object.keys(extras[p.city] ?? {}))
    const pool = [...new Set([...p.stops, ...candidates.filter(eligible)])]
    const schedule = buildGroup(p, pool, priorities, preferred, extension)
    return {
      ...p,
      schedule,
      beePicks: schedule.flat().filter((n) => !p.stops.includes(n)),
      saved: false,
    }
  }
  const pool = [...new Set([...preferred, ...catalog.filter(eligible)])]
  const limit = p.days * (p.availability === 'All day' ? 3 : 2)
  const selected = pool.slice(0, limit)
  const schedule = Array.from({ length: p.days }, () => [] as string[])
  const used = Math.min(selected.length, p.days)
  selected.forEach((s, i) =>
    schedule[Math.floor((i * used) / selected.length)].push(s),
  )
  // Keep the original order when it fits. Otherwise use the same per-day
  // limits and currency conversion as group planning and the schedule.
  const budget = limitFor(p.budget)
  if (
    schedule.some(
      (day) =>
        day.reduce(
          (sum, stop) => sum + (admission(p.city, stop).euros ?? 0),
          0,
        ) > budget,
    )
  ) {
    const balanced = buildGroup(p, pool, tripPriorities(p), preferred, true)
    return { ...p, schedule: balanced, beePicks: balanced.flat(), saved: false }
  }
  return { ...p, schedule, beePicks: schedule.flat(), saved: false }
}
export function visitTime(
  p: Pick<Plan, 'community' | 'availability'>,
  index: number,
) {
  const start: Record<string, number> = {
    Morning: 8,
    Afternoon: 13,
    Evening: 18,
    'All day': 9,
  }
  const spacing = p.community
    ? [0, 90, 180, 300, 420, 540]
    : p.availability === 'All day'
      ? [0, 150, 360, 450, 540, 630]
      : [0, 90, 150, 210, 270, 330]
  const time =
    start[p.availability] * 60 + (spacing[index] ?? 630 + 90 * (index - 5))
  return time >= 1440
    ? 'Flexible'
    : String(Math.floor(time / 60)).padStart(2, '0') +
        ':' +
        String(time % 60).padStart(2, '0')
}
export function copyRoute(route: Route): Trip {
  return {
    ...fresh(),
    city: route.city,
    community: true,
    title: route.city + ' · My itinerary',
    party: 'Solo',
    schedule: [[...route.stops]],
    saved: false,
  }
}
