import { groupTimes } from './group'
import { type Trip, visitTime } from './trips'
export const illustrations = {
  Weather: [
    ['RainCloud', '12.5% 7.5% 37.5% 7.5%', '-5.5% -3.24%'],
    ['Rain', '72.5% 57.5% 12.5% 20%', '-21.67% -14.45%'],
    ['Lightning', '50% 20% 7.5% 46.25%', '-6.47% -8.15%'],
  ],
  Delay: [
    ['ClockFeet', '77.5% 22.5% 12.5% 22.5%', '-37.5% -6.82%'],
    ['ClockBells', '8.67% 9.61% 70% 9.61%', '-14.66% -3.87% -14.65% -3.87%'],
    ['ClockBody', '20% 17.5% 15% 17.5%', '-4.81%'],
    ['ClockFace', '35% 32.5% 30% 32.5%', '-6.43%'],
  ],
  'Low energy': [
    ['SleepyMoon', '11.57% 15% 13.2% 12.62%', '-4% -4.15% -3.99% -4.15%'],
    ['TinyZ', '20.25% 16.5% 66.25% 71%', '-17.59% -19%'],
  ],
  Budget: [
    ['PiggyBank', '31.67% 10% 12.5% 7.38%', '-4.03% -2.72%'],
    ['GoldCoin', '6.25% 40% 68.75% 35%', '-9%'],
  ],
  Closed: [
    ['Hanger', '7.5% 22.5% 62.5% 22.5%', '0 -5.68% -10.42% -5.68%'],
    ['ShopSign', '35% 12.5% 12.5% 12.5%', '-5.95% -4.17%'],
  ],
  Crowds: [
    ['TealFriend', '13.75% 52.5% 20% 7.5%', '-3.21% -5.31%'],
    ['BlueFriend', '13.75% 7.5% 20% 52.5%', '-3.21% -5.31%'],
    ['OrangeFriend', '26.75% 28.75% 12.5% 28.75%', '-3.5% -5%'],
  ],
  Other: [
    ['SpeechBubble', '12.5% 11.25% 13.75% 11.25%', '-4.07% -3.87%'],
    ['QuestionMark', '28.62% 40.75% 33.5% 41%', '-9.24% -19.17% 0 -19.17%'],
  ],
}
export type Issue = keyof typeof illustrations
export const reasons: Record<Issue, string> = {
  Weather: 'Rain or heat',
  Delay: 'Running late',
  'Low energy': 'Need a break',
  Budget: 'Spending too much',
  Closed: 'Venue unavailable',
  Crowds: 'Too busy or sold out',
  Other: 'Tell Bee what happened',
}
// Local examples for usability testing. These are not live listings.
const options: Record<string, string[]> = {
  Rome: [
    'Capitoline Museums',
    'Piazza Venezia café',
    'Monti neighborhood walk',
    'Arch of Constantine',
    'Celio district',
    'Palazzo Massimo',
  ],
  Milan: [
    'Museo del Novecento',
    'Brera café',
    'Porta Nuova walk',
    'Arco della Pace',
    'Giardini della Guastalla',
    'Poldi Pezzoli Museum',
  ],
  Bologna: [
    'Archaeological Museum',
    'Piazza Maggiore café',
    'Portico walk',
    'Porta Saragozza',
    'Giardini Margherita',
    'Palazzo Pepoli',
  ],
  Florence: [
    'Bargello Museum',
    'Oltrarno café',
    'Arno river walk',
    'Piazza della Signoria',
    'Rose Garden',
    'Palazzo Strozzi',
  ],
  Palermo: [
    'Salinas Museum',
    'Kalsa café',
    'Foro Italico walk',
    'Porta Nuova',
    'Villa Giulia',
    'Palazzo Abatellis',
  ],
  Venice: [
    'Museo Correr',
    'Dorsoduro café',
    'Zattere walk',
    'Ponte dei Sospiri',
    'Sant’Elena gardens',
    'Ca’ Rezzonico',
  ],
  Naples: [
    'Archaeological Museum',
    'Chiaia café',
    'Via Caracciolo walk',
    'Porta Capuana',
    'Villa Comunale',
    'Capodimonte Museum',
  ],
  Capri: [
    'Museo Cerio',
    'Anacapri café',
    'Via Krupp viewpoint',
    'Arco Naturale',
    'Punta Cannone',
    'Casa Rossa',
  ],
  Paris: [
    'Musée de l’Orangerie',
    'Saint-Germain café',
    'Seine river walk',
    'Arc de Triomphe',
    'Parc Monceau',
    'Musée Rodin',
  ],
  London: [
    'National Gallery',
    'Covent Garden café',
    'South Bank walk',
    'Wellington Arch',
    'Regent’s Park',
    'Tate Modern',
  ],
}
export type Change = {
  day: number
  source: string
  action: 'replace' | 'shorten' | 'skip' | 'swap' | 'rest' | 'bus'
  target: string
  heading: string
  detail: string
}
export function suggestions(
  trip: Trip,
  day: number,
  index: number,
  issue: Issue,
): Change[] {
  const stops = trip.schedule[day],
    source = stops[index],
    next = stops[index + 1]
  if (!source) return []
  const [museum, cafe, walk, landmark, park, second] = options[trip.city] ?? [
    'City museum',
    'a local café',
    trip.city + ' walking tour',
    'Old town',
    'City park',
    'Art gallery',
  ]
  const make = (
    action: Change['action'],
    target: string,
    heading: string,
    detail: string,
  ): Change => ({ day, source, action, target, heading, detail })
  const indoor = make(
    'replace',
    museum,
    'Visit a museum',
    'Move indoors and explore ' + museum + '.',
  )
  const coffee = make(
    'replace',
    cafe,
    'Take a covered break',
    'Wait out the weather at ' + cafe + '.',
  )
  const quiet = make(
    'replace',
    park,
    'Find a quieter spot',
    'Take a slower walk around ' + park + '.',
  )
  const swap = make(
    'swap',
    next,
    'Change the order',
    'Visit ' + next + ' first and return to ' + source + ' later.',
  )
  const choices: Record<Issue, Change[]> = {
    Weather: [
      indoor,
      coffee,
      make(
        'replace',
        second,
        'Explore another collection',
        'Try ' + second + ' for an indoor visit.',
      ),
    ],
    Delay: [
      make(
        'shorten',
        '30 min shorter',
        'Shorten the visit',
        'Keep the highlights and leave 30 minutes earlier.',
      ),
      make(
        'skip',
        'Skip this stop',
        'Skip this stop',
        'Remove ' + source + ' and keep the rest of the day intact.',
      ),
    ],
    'Low energy': [
      make(
        'rest',
        '30 min break',
        'Rest for 30 minutes',
        'Pause at a café before ' +
          source +
          '. Later visits will move back by 30 minutes.',
      ),
      make(
        'bus',
        next,
        'Walk less',
        'Plan a bus ride to ' + next + ' instead of walking.',
      ),
      coffee,
    ],
    Budget: [
      make(
        'replace',
        walk,
        'Choose a free stop',
        'Try a self-guided walk instead of a paid visit.',
      ),
      make(
        'replace',
        trip.city + ' bakery break',
        'Try a local bakery',
        'Pick up a snack and keep the rest of your budget for later.',
      ),
    ],
    Closed: [
      make(
        'replace',
        landmark,
        'Visit another landmark',
        'Visit ' + landmark + ' instead. Check access before leaving.',
      ),
      swap,
    ],
    Crowds: [quiet, swap],
    Other: [indoor, quiet],
  }
  const used = trip.schedule.flat()
  return [
    ...choices[issue],
    quiet,
    indoor,
    coffee,
    make('skip', 'Skip this stop', 'Skip this stop', 'Keep your other plans.'),
  ]
    .filter((c, i, all) => {
      if (
        all.findIndex((a) => a.action === c.action && a.target === c.target) !==
        i
      )
        return false
      if (c.action === 'replace') return !used.includes(c.target)
      if (c.action === 'swap' || c.action === 'bus')
        return (
          !!next &&
          (c.action === 'swap' ||
            (!trip.adjustments?.[source]?.bus && index % 2 === 0))
        )
      return !trip.adjustments?.[source]?.[c.action as 'rest' | 'shorten']
    })
    .slice(0, 2)
}
export function describe(c: Change) {
  switch (c.action) {
    case 'replace':
      return 'Replace ' + c.source + ' with ' + c.target
    case 'swap':
      return 'Visit ' + c.target + ' before ' + c.source
    case 'skip':
      return 'Skip ' + c.source
    case 'rest':
      return 'Take a 30-minute break before ' + c.source
    case 'bus':
      return 'Take the bus from ' + c.source + ' to ' + c.target
    case 'shorten':
      return 'Spend 30 minutes less at ' + c.source
  }
}
function completedChange(c: Change) {
  switch (c.action) {
    case 'replace':
      return c.source + ' replaced with ' + c.target + '.'
    case 'swap':
      return c.target + ' moved before ' + c.source + '.'
    case 'skip':
      return c.source + ' removed from the schedule.'
    case 'rest':
      return 'Added a 30-minute break before ' + c.source + '.'
    case 'bus':
      return 'Switched to the bus from ' + c.source + ' to ' + c.target + '.'
    case 'shorten':
      return 'Shortened the visit to ' + c.source + ' by 30 minutes.'
  }
}
export function currentChange(t: Trip, c: Change) {
  const list = t.schedule[c.day],
    i = list?.indexOf(c.source) ?? -1
  return (
    i >= 0 &&
    (c.action !== 'replace' || !t.schedule.flat().includes(c.target)) &&
    (!['swap', 'bus'].includes(c.action) || list[i + 1] === c.target)
  )
}
export function applyChange(t: Trip, c: Change): Trip {
  if (!currentChange(t, c)) return { ...t, vote: undefined }
  const schedule = t.schedule.map((d) => [...d]),
    stops = schedule[c.day],
    i = stops.indexOf(c.source)
  const adjustments = { ...t.adjustments }
  if (c.action === 'replace') stops[i] = c.target
  else if (c.action === 'skip') stops.splice(i, 1)
  else if (c.action === 'swap')
    [stops[i], stops[i + 1]] = [stops[i + 1], stops[i]]
  else
    adjustments[c.source] = {
      ...adjustments[c.source],
      [c.action]: c.action === 'bus' ? c.target : true,
    }
  return {
    ...t,
    excluded:
      c.action === 'skip' || c.action === 'replace'
        ? [...new Set([...(t.excluded ?? []), c.source])]
        : t.excluded,
    schedule,
    adjustments,
    vote: undefined,
    saved: false,
    lastChange: {
      createdAt: Date.now(),
      text: completedChange(c),
      day: c.day,
      schedule: t.schedule,
      adjustments: t.adjustments,
      saved: t.saved,
    },
  }
}
export function timeAt(t: Trip, day: number, index: number) {
  const base =
    t.party === 'Group'
      ? (groupTimes(t, t.schedule[day].length)[index] ?? 'Flexible')
      : visitTime(t, index)
  if (base === 'Flexible') return base
  const [h, m] = base.split(':').map(Number)
  const offset = t.schedule[day]
    .slice(0, index + 1)
    .reduce(
      (minutes, s, i) =>
        minutes +
        (t.adjustments?.[s]?.rest ? 30 : 0) -
        (i < index && t.adjustments?.[s]?.shorten ? 30 : 0),
      0,
    )
  const minutes = h * 60 + m + offset
  return minutes >= 1440
    ? 'Flexible'
    : String(Math.floor(minutes / 60)).padStart(2, '0') +
        ':' +
        String(minutes % 60).padStart(2, '0')
}
export function issueFor(text: string): Issue | undefined {
  return Object.entries({
    Weather: /rain|weather|indoor|hot|heat|storm|piogg|coperto|meteo/i,
    Delay: /late|delay|shorter|skip|ritard/i,
    'Low energy': /tired|rest|break|walk less|energy|stanc/i,
    Budget: /free|cheap|budget|cost|expensive|econom|gratis/i,
    Closed: /closed|shut|chius/i,
    Crowds: /crowd|busy|sold out|quiet|folla/i,
  }).find(([, regex]) => regex.test(text))?.[0] as Issue | undefined
}
