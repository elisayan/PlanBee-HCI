import { test, expect } from '@playwright/test'
import {
  fresh,
  generate,
  additionalDays,
  copyRoute,
  type Plan,
} from '../src/trips'
import { dailyBalance, visitInfo, shortenTrip } from '../src/travel'
import { timeAt } from '../src/changes'
import { places, routes } from '../src/data'

const group = (overrides: Partial<Plan> = {}) =>
  generate({
    ...fresh(),
    party: 'Group',
    members: ['Maya'],
    city: 'Rome',
    budget: 'Up to €40',
    days: 5,
    ...overrides,
  })
test('Five days in Rome respect both budgets and include Maya on the food walk', () => {
  const trip = group()
  expect(new Set(trip.schedule.flat()).size).toBe(15)
  trip.schedule.forEach((_, day) =>
    expect(dailyBalance(trip, day).over).toBe(false),
  )
  const day = trip.schedule.findIndex((stops) =>
    stops.includes('Monti food walk'),
  )
  const i = trip.schedule[day].indexOf('Monti food walk')
  expect(visitInfo(trip, day, i).summary).toContain('You & Maya')
  expect(timeAt(trip, day, i)).toMatch(/^1[2-7]:/)
  expect(trip.schedule.flat()).toContain('Colosseum')
})
test('Joined trips use the host preferences and do not assign people outside their hours', () => {
  const trip = group({
    joined: true,
    members: [],
    days: 1,
    availability: 'Morning',
    priority: 'Culture',
    host: { budget: '€40–80', availability: 'Evening', priority: 'Outdoors' },
  })
  expect(trip.schedule[0]).toEqual(['Colosseum', 'Villa Borghese'])
  expect(visitInfo(trip, 0, 0).summary).toBe('You · €18')
  expect(visitInfo(trip, 0, 1).summary).toBe('Alex · Included')
})
test('Automatic plans respect daily limits across cities and availability windows', () => {
  for (const city of Object.keys(places))
    for (const availability of ['Morning', 'Afternoon', 'Evening', 'All day']) {
      const trip = group({ city, availability, days: 3 })
      expect(trip.schedule.flat().length).toBeGreaterThan(0)
      trip.schedule.forEach((_, d) => {
        const balance = dailyBalance(trip, d)
        expect(balance.over, city + availability).toBe(false)
        expect(balance.unscheduled).toBe(false)
      })
    }
})
test('Manual visits remain selected and warn about overages', () => {
  const stops = ['Eiffel Tower', 'Musée d’Orsay', 'Louvre Museum']
  const trip = group({ days: 1, city: 'Paris', stops })
  expect(trip.schedule[0].sort()).toEqual([...stops].sort())
  expect(dailyBalance(trip, 0).over).toBe(true)
})
test('Selections and review survive reload, and group totals update in Activities', async ({
  page,
}, info) => {
  await page.goto('/#city/Paris')
  for (const name of ['Eiffel Tower', 'Musée d’Orsay', 'Louvre Museum'])
    await page.getByLabel('Select ' + name).click()
  await page.reload()
  await page.getByText('Add to itinerary (3)').click()
  const review = page.getByRole('dialog')
  await review.getByText('Louvre Museum').click()
  await page.reload()
  await expect(
    review.getByRole('button', { name: /Louvre Museum/ }),
  ).toHaveAttribute('aria-pressed', 'false')
  await review.getByText('Louvre Museum').click()
  await review.getByText('Done').click()
  await page.getByText('Next page').click()
  await page.getByText('Group trip').click()
  await page.getByText('Next page').click()
  await page.getByText('Invite PlanBee friends').click()
  await page.getByRole('button', { name: /Maya/ }).click()
  await page.getByText('Invite (1)').click()
  await page.getByText('Done').click()
  await page.getByText('Up to €40', { exact: true }).click()
  await page.getByText('Review group preferences').click()
  await page.getByText('Generate itinerary').click()
  await expect(page.getByRole('alert')).toContainText('Over daily budget')
  await expect(page.locator('.visit')).toHaveCount(3)
  await page.screenshot({ path: info.outputPath('group.png') })
  await page.getByText('Edit', { exact: true }).click()
  await page.getByText('Remove', { exact: true }).first().click()
  await page.getByRole('button', { name: /Remove .+\?/ }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.dailyBudget')).toContainText('€38 / €40')
})

test('Must-sees and extra visits share the daily budget without duplicates', () => {
  for (const party of ['Solo', 'Group'] as const) {
    const trip = group({
      party,
      days: 2,
      stops: ['Pantheon', 'Pantheon'],
      interests: ['Nature'],
      excluded: ['Colosseum'],
    })
    const names = trip.schedule.flat()
    expect(trip.schedule.map((d) => d.length)).toEqual([3, 3])
    expect(new Set(names).size).toBe(6)
    expect(names).toContain('Pantheon')
    expect(names).toContain('Villa Borghese')
    expect(names).not.toContain('Colosseum')
    expect(trip.beePicks).toHaveLength(5)
    trip.schedule.forEach((_, day) =>
      expect(dailyBalance(trip, day).over).toBe(false),
    )
  }
})
test('Keep excess choices, respect short days and stop when the city runs out', () => {
  for (const party of ['Solo', 'Group'] as const) {
    const choices = ['Trevi Fountain', 'Pantheon', 'Colosseum', 'Roman Forum']
    const trip = group({ party, days: 1, stops: choices })
    expect(trip.schedule.flat().sort()).toEqual([...choices].sort())
    const short = group({
      party,
      days: 1,
      availability: 'Afternoon',
      stops: ['Pantheon'],
    })
    expect(short.schedule[0]).toHaveLength(2)
    const long = group({
      party,
      city: 'Barcelona',
      days: 14,
      stops: ['Casa Milà'],
    })
    expect(long.schedule.flat().sort()).toEqual([...places.Barcelona].sort())
  }
})

test('Extend a custom trip without recycling visits or removed choices', () => {
  for (const party of ['Solo', 'Group'] as const) {
    const trip = group({
      party,
      days: 1,
      stops: ['Pantheon'],
      availability: 'Afternoon',
      excluded: ['Colosseum'],
    })
    const initial = structuredClone(trip)
    const added = additionalDays(trip, 4)
    expect(trip).toEqual(initial)
    expect(added.map((d) => d.length)).toEqual([2, 2, 2])
    const schedule = [...trip.schedule, ...added]
    expect(new Set(schedule.flat()).size).toBe(8)
    expect(schedule.flat()).not.toContain('Colosseum')
    for (let i = 1; i < 4; i++)
      expect(dailyBalance({ ...trip, schedule, days: 4 }, i).over).toBe(false)
  }
})
test('Copied community trips use extra places and leave only exhausted days free', () => {
  const trip = copyRoute(routes.find((r) => r.city === 'Paris')!)
  const added = additionalDays(trip, 5)
  expect(added.map((d) => d.length)).toEqual([1, 1, 1, 0])
  expect(new Set([...trip.schedule, ...added].flat()).size).toBe(9)
  expect(
    additionalDays(
      { ...trip, days: 5, schedule: [...trip.schedule, ...added] },
      6,
    ),
  ).toEqual([[]])
})

test('Shorter trips retain every personal stop even above capacity', () => {
  for (const party of ['Solo', 'Group'] as const) {
    const trip = group({
      party,
      days: 4,
      stops: ['Pantheon', 'Trevi Fountain'],
    })
    trip.beePicks = []
    trip.schedule = [
      ['Colosseum', 'Roman Forum'],
      [],
      ['Trevi Fountain', 'Spanish Steps'],
      ['Villa Borghese', 'Pantheon', 'Trastevere'],
    ]
    const original = structuredClone(trip)
    for (const days of [1, 2, 3]) {
      const result = shortenTrip(trip, days)
      const counts = result.schedule.map((d) => d.length)
      expect(result.schedule).toHaveLength(days)
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1)
      expect(result.schedule.flat().sort()).toEqual(trip.schedule.flat().sort())
      expect(result.busy).toBe(days < 3)
    }
    expect(trip).toEqual(original)
  }
})
test('Bee prefers a day that can cover a new admission charge', () => {
  const trip = group({ days: 3, party: 'Solo' })
  trip.beePicks = []
  trip.schedule = [['Colosseum'], ['Roman Forum'], ['Monti food walk']]
  const result = shortenTrip(trip, 2)
  expect(result.schedule[1]).toContain('Monti food walk')
  expect(result.over).toBe(false)
  expect(shortenTrip(trip, 1).over).toBe(true)
})

test('Shortening keeps must-sees, drops only existing Bee suggestions and honors availability', () => {
  for (const party of ['Solo', 'Group'] as const) {
    for (const availability of ['All day', 'Afternoon']) {
      const trip = group({
        party,
        days: 4,
        availability,
        stops: ['Pantheon', 'Villa Borghese'],
      })
      const old = structuredClone(trip)
      const result = shortenTrip(trip, 2)
      const kept = result.schedule.flat()
      expect(kept).toEqual(expect.arrayContaining(trip.stops))
      expect(result.schedule.map((d) => d.length)).toEqual(
        availability === 'All day' ? [3, 3] : [2, 2],
      )
      expect([...kept, ...result.removed].sort()).toEqual(
        trip.schedule.flat().sort(),
      )
      expect(result.removed.every((n) => trip.beePicks?.includes(n))).toBe(true)
      expect(result.busy || result.over).toBe(false)
      expect(trip).toEqual(old)
    }
  }
})
test('Automatic solo and group trips can be shortened without preselection', () => {
  for (const party of ['Solo', 'Group'] as const) {
    const trip = group({ party, days: 3 })
    const result = shortenTrip(trip, 1)
    expect(result.schedule[0]).toHaveLength(3)
    expect(result.removed.length).toBeGreaterThan(0)
  }
})
test('Never restore a removed choice or discard a confirmed booking', () => {
  const trip = group({ party: 'Solo', days: 3, stops: ['Pantheon'] })
  trip.schedule = trip.schedule.map((d) => d.filter((n) => n !== 'Pantheon'))
  const booked = trip.schedule.flat().at(-1)!
  trip.passes = { [booked]: true }
  const result = shortenTrip(trip, 1)
  expect(result.schedule.flat()).toContain(booked)
  expect(result.schedule.flat()).not.toContain('Pantheon')
})

test('A custom shortlist keeps personal and booked visits and never substitutes unchecked suggestions', () => {
  const trip = group({ days: 3, stops: ['Pantheon'] })
  const [booked, ...other] = trip.beePicks!
  trip.passes = { [booked]: true }
  const empty = shortenTrip(trip, 1, new Set())
  expect(empty.schedule.flat().sort()).toEqual(['Pantheon', booked].sort())
  const full = shortenTrip(trip, 1, new Set(other))
  expect(full.busy).toBe(true)
  expect(full.schedule.flat().sort()).toEqual(trip.schedule.flat().sort())
})
