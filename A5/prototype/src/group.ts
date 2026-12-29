import type { Plan } from './trips'
import { admission } from './prices'

export const friends: Record<
  string,
  { tags: string; budget: string; availability: string; priority: string }
> = {
  Maya: {
    tags: 'Food  ·  Museums',
    budget: 'Up to €40',
    availability: 'Afternoon',
    priority: 'Food',
  },
  Luca: {
    tags: 'Nature  ·  Walking',
    budget: '€40–80',
    availability: 'All day',
    priority: 'Outdoors',
  },
  Mia: {
    tags: 'Art  ·  Photography',
    budget: '€40–80',
    availability: 'All day',
    priority: 'Art',
  },
  Noah: {
    tags: 'Cycling  ·  Food',
    budget: 'Up to €40',
    availability: 'Morning',
    priority: 'Cycling',
  },
}
export function travelers(p: Plan) {
  const list = [
    {
      name: 'You',
      budget: p.budget,
      availability: p.availability,
      priority: p.priority,
    },
  ]
  if (p.party !== 'Group') return list
  if (p.joined) list.push({ name: 'Alex', ...(p.host ?? friends.Maya) })
  for (const name of p.members ??
    (!p.joined && 'schedule' in p ? ['Maya'] : [])) {
    if (Object.hasOwn(friends, name)) list.push({ name, ...friends[name] })
  }
  return list
}
export function travelerCount(p: Plan) {
  const n = travelers(p).length
  return n === 1 ? '1 traveler' : n + ' travelers'
}
export const limitFor = (budget: string) =>
  budget === 'Up to €40' ? 40 : budget === '€40–80' ? 80 : Infinity
const periods: Record<string, string[]> = {
  Morning: ['08:00', '10:00'],
  Afternoon: ['13:00', '15:30'],
  Evening: ['18:00', '20:00'],
  'All day': ['09:00', '13:00', '15:30'],
}
export function overlap(p: Plan) {
  const windows = [
    ...new Set(
      travelers(p)
        .map((t) => t.availability)
        .filter((a) => a !== 'All day'),
    ),
  ]
  return windows.length > 1 ? null : (windows[0] ?? 'All day')
}
export function attendees(p: Plan, time: string) {
  const hour = Number(time.slice(0, 2))
  const period = hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening'
  return travelers(p).map(
    (person) =>
      Number.isFinite(hour) &&
      (person.availability === 'All day' || person.availability === period),
  )
}
// Keep the shared window even on days with only one visit.
export function groupTimes(p: Plan, count: number) {
  const common = overlap(p)
  const windows = [...new Set(travelers(p).map((t) => t.availability))]
  if (!common)
    return windows
      .filter((a) => a !== 'All day')
      .map((a) => periods[a][0])
      .sort()
  if (common === 'All day' || (count > 3 && windows.length > 1))
    return ['09:00', '11:30', '15:00', '17:30', '20:00', '22:00']
  if (count <= 2 || windows.length === 1) return periods[common]
  return common === 'Morning'
    ? ['08:00', '10:00', '13:00']
    : common === 'Evening'
      ? ['13:00', '18:00', '20:00']
      : ['09:00', '13:00', '15:30']
}

export function buildGroup(
  p: Plan,
  pool: string[],
  priority: string[][],
  interests: string[],
  spreadAcrossDays = false,
) {
  const required = new Set(p.stops)
  const limits = travelers(p).map((t) => limitFor(t.budget))
  const capacity = groupTimes(p, 3).length >= 3 ? 3 : 2
  const days: string[][] = Array.from({ length: p.days }, () => [])
  const prices = new Map(
    pool.map((name) => [name, admission(p.city, name).euros ?? 0]),
  )
  const remaining = new Set(pool)
  // Compare at most three visits at a time. Never spend the same traveler's
  // allowance twice, even if a different companion joins later in the day.
  for (let d = 0; d < p.days && remaining.size; d++) {
    // Reserve room on every remaining day before scoring optional visits.
    const quota = Math.min(capacity, Math.ceil(required.size / (p.days - d)))
    const count = Math.min(
      capacity,
      spreadAcrossDays || overlap(p) || p.stops.length
        ? Math.ceil(remaining.size / (p.days - d))
        : remaining.size,
    )
    let best: string[] = []
    for (let size = count; size > 0 && !best.length; size--) {
      const slots = groupTimes(p, size)
        .slice(0, size)
        .map((time) => attendees(p, time))
      let bestScore = -Infinity
      function search(
        chosen: string[],
        spent: number[],
        matched: boolean[],
        score: number,
      ) {
        const picked = chosen.filter((n) => required.has(n)).length
        if (picked > quota || picked + size - chosen.length < quota) return
        if (chosen.length === size) {
          // A must-see may exceed a limit. Never add paid extras to that overage.
          if (
            spent.some(
              (cost, i) =>
                cost > limits[i] &&
                chosen.some(
                  (n, j) =>
                    !required.has(n) && slots[j][i] && prices.get(n)! > 0,
                ),
            )
          )
            return
          const over = spent.reduce(
            (sum, cost, i) => sum + Math.max(0, cost - limits[i]),
            0,
          )
          const total = score - over * 10000
          if (total > bestScore) {
            bestScore = total
            best = chosen
          }
          return
        }
        const participants = slots[chosen.length]
        for (const name of remaining) {
          if (chosen.includes(name)) continue
          const next = spent.map(
            (amount, i) => amount + (participants[i] ? prices.get(name)! : 0),
          )
          if (
            !required.has(name) &&
            next.some((amount, i) => amount > limits[i] && amount > spent[i])
          )
            continue
          const hits = priority.map(
            (list, i) => participants[i] && list.includes(name),
          )
          let value = interests.includes(name) ? 12 : 0
          for (const [i, hit] of hits.entries()) {
            if (hit)
              value +=
                (matched[i] ? 1 : 100) + (priority[i][0] === name ? 5 : 0)
          }
          search(
            [...chosen, name],
            next,
            matched.map((v, i) => v || hits[i]),
            score + value,
          )
        }
      }
      search(
        [],
        limits.map(() => 0),
        limits.map(() => false),
        0,
      )
    }
    days[d] = best
    best.forEach((name) => {
      remaining.delete(name)
      required.delete(name)
    })
  }
  // Keep explicit stops even when the requested duration cannot fit them.
  for (const name of required) {
    const shortest = days.reduce((a, b) => (a.length <= b.length ? a : b))
    shortest.push(name)
  }
  return days
}
