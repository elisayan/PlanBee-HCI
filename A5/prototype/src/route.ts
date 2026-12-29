import { romeVisits } from './romeVisits'
import { communityStop } from './community'
import { maps } from './maps'
import { places, extras } from './data'
import { results } from './catalog'
import { rome, type Trip } from './trips'
const extraPins: Record<string, number[]> = {
  'Monti food walk': [252, 109],
  'Vatican Museums': [48, 48],
  'St. Peter’s Basilica': [55, 72],
  'Castel Sant’Angelo': [116, 67],
  'Spanish Steps': [194, 49],
  'Campo de’ Fiori': [148, 108],
  'Piazza Navona': [159, 89],
  'Botanical Garden': [114, 128],
  'Janiculum Hill': [91, 136],
}

export function catalog(city: string) {
  return [
    ...new Set([
      ...(city === 'Rome' ? rome : places[city]),
      ...Object.keys(extras[city] ?? {}),
      ...Object.values(results)
        .flat()
        .filter(([c]) => c === city)
        .map(([, s]) => s),
    ]),
  ]
}
export function point(city: string, name: string) {
  const idx = places[city].indexOf(name)
  return (
    (maps[city] ?? maps.Bologna).pts[idx] ??
    (city === 'Rome' ? romeVisits[name]?.point : undefined) ??
    extraPins[name] ??
    extras[city]?.[name]
  )
}
export function distance(city: string, a: string, b: string) {
  const x = point(city, a),
    y = point(city, b)
  return x && y ? Math.hypot(x[0] - y[0], x[1] - y[1]) : Infinity
}
export function near(city: string, anchor: string, names: string[]) {
  return names
    .filter((n) => Number.isFinite(distance(city, anchor, n)))
    .sort((a, b) => distance(city, anchor, a) - distance(city, anchor, b))
}
export function suggest(t: Trip, day: number, names: string[]) {
  const prefs = new Set([...t.interests, t.priority])
  const matches = new Set(
    Object.entries(results)
      .filter(([tag]) => prefs.has(tag))
      .flatMap(([, items]) =>
        items.filter(([city]) => city === t.city).map(([, n]) => n),
      ),
  )
  const last = t.schedule[day].at(-1)
  return [...names]
    .sort(
      (a, b) =>
        Number(matches.has(b)) - Number(matches.has(a)) ||
        (last ? distance(t.city, last, a) - distance(t.city, last, b) : 0),
    )
    .slice(0, 4)
}
// Schedule, directions and Bee share the same sample leg estimates.
export function legEstimate(trip: Trip, from: string, to: string) {
  const city = trip.city
  if (trip.adjustments?.[from]?.bus === to && to) return '12 min by bus'
  const saved =
    communityStop(city, from, to)?.leg ?? communityStop(city, to, from)?.leg
  if (saved) return saved
  const pair = [from, to]
  if (pair.includes('Roman Forum') && pair.includes('Colosseum'))
    return '15 min walk'
  if (pair.includes('Roman Forum') && pair.includes('Monti food walk'))
    return '12 min by bus'
  const d = distance(city, from, to)
  if (!Number.isFinite(d)) return '15 min walk'
  return Math.max(3, Math.round(d / 6)) + (d > 95 ? ' min by bus' : ' min walk')
}
export function optimize(trip: Trip, stops: string[]) {
  if (stops.some((n) => !point(trip.city, n))) return null
  const cost = new Map<string, number>()
  const minutes = (list: string[]) =>
    list.slice(1).reduce((sum, n, i) => {
      const key = list[i] + '→' + n
      if (!cost.has(key))
        cost.set(key, parseInt(legEstimate(trip, list[i], n), 10))
      return sum + cost.get(key)!
    }, 0)
  const before = minutes(stops)
  let after = before,
    order = stops
  // Reverse sections until no single reversal shortens the open route.
  let improved = true
  while (improved) {
    improved = false
    for (let i = 0; i < order.length - 1; i++)
      for (let j = i + 2; j <= order.length; j++) {
        const candidate = [
          ...order.slice(0, i),
          ...order.slice(i, j).reverse(),
          ...order.slice(j),
        ]
        const score = minutes(candidate)
        if (score < after) {
          order = candidate
          after = score
          improved = true
        }
      }
  }
  return { before, after, order }
}
