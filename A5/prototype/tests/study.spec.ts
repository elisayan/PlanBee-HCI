import { test, expect, type Page } from '@playwright/test'
async function checkStops(page: Page) {
  await expect(page.locator('.routeMap button')).toHaveCount(3)
  const centers = await page.locator('.routeMap button').evaluateAll((nodes) =>
    nodes.map((el) => {
      const r = el.getBoundingClientRect()
      return [r.x, r.y]
    }),
  )
  centers.forEach(([x, y], i) =>
    centers
      .slice(0, i)
      .forEach(([u, v]) =>
        expect(Math.hypot(x - u, y - v)).toBeGreaterThanOrEqual(27),
      ),
  )
  const photos = page.locator('.visitCard img.crop, .visitCard .crop img')
  await expect(photos).toHaveCount(3)
  await photos.evaluateAll((nodes) =>
    Promise.all(nodes.map((el) => (el as HTMLImageElement).decode())),
  )
}
test('Tasks 1, 2 and 3 use the same group trip from Home', async ({
  page,
}, info) => {
  test.setTimeout(45000)
  page.setDefaultTimeout(5000)
  const text = (s: string) => page.getByText(s, { exact: true })
  const button = (s: string) =>
    page.getByRole('button', { name: s, exact: true })
  const snap = (name: string) =>
    page.screenshot({
      path: info.outputPath(name + '.png'),
      animations: 'disabled',
    })
  const schedule = page.locator('.visitCard strong')
  const save = async () => {
    await button('Save').tap()
    await text('View my trips').tap()
    await expect(page.locator('.historyPage')).toBeVisible()
    await page.reload()
  }
  await page.goto('/?study=1#home')
  await text('Trips').tap()
  await expect(page.locator('.historyCard')).toHaveCount(0)
  await page.locator('header button').tap()
  const snapshots: string[][] = []
  await page.getByRole('link', { name: 'Start a trip' }).tap()
  await page.getByText('Create a new trip').tap()
  await text('Rome').tap()
  for (let i = 0; i < 4; i++) await button('Increase days').tap()
  await page.getByText('Next page').tap()
  await page.getByText('Group trip').tap()
  await page.getByText('Next page').tap()
  await expect(page.locator('.tripcode')).toContainText(/\d{5}/)
  await text('Invite PlanBee friends').tap()
  await page.getByRole('button', { name: /Maya/ }).tap()
  await text('Invite (1)').tap()
  await text('Done').tap()
  for (const s of ['Up to €40', 'All day', 'Culture']) await text(s).tap()
  await page.getByText('Review group preferences').tap()
  await expect(page.locator('.person').last()).toContainText('Afternoon')
  await expect(page.locator('.person').last()).toContainText('Food')
  await snap('preferences')
  await page.getByText('Generate itinerary').tap()
  await expect(page.locator('.days button')).toHaveCount(5)
  for (const [index, [you, maya]] of [
    [28, 10],
    [30, 25],
    [36, 16],
    [0, 0],
    [5, 5],
  ].entries()) {
    await button('Day ' + (index + 1)).tap()
    await checkStops(page)
    snapshots.push(await page.locator('.visit').allInnerTexts())
    await expect(page.locator('.dailyBudget span')).toHaveText([
      'You · €' + you + ' / €40',
      'Maya · €' + maya + ' / €40',
    ])
    await expect(page.locator('.visit').first()).not.toContainText('Maya')
    await expect(page.locator('.visit').nth(1)).toContainText('You & Maya')
    await expect(page.locator('.visit').nth(2)).toContainText('You & Maya')
    await snap('day' + (index + 1))
  }
  const tripId = page.url().split('#itinerary/')[1].split('/')[0]
  await save()
  await expect(page.locator('.historyCard')).toHaveCount(1)
  await snap('history')
  await page.locator('.towns a').getByText('Rome').tap()
  await expect(page).toHaveURL(new RegExp('#itinerary/' + tripId + '/'))

  await button('Day 2').tap()
  const food = page.locator('.visit').filter({ hasText: 'Monti food walk' })
  await expect(food).toContainText('13:00')
  await expect(food).toContainText('You & Maya · €25 each')
  await expect(food).toContainText('1 h 30 min')
  await button('Day 1').tap()
  await button('Tickets & bookings for Colosseum').tap()
  const panel = page.getByRole('dialog')
  for (const s of ['Not booked', '09:00', '€18'])
    await expect(panel).toContainText(s)
  await snap('ticket')
  await text('Back to schedule').tap()
  await page.locator('.leg').first().tap()
  await expect(panel).toContainText('Roman Forum')
  await expect(panel).toContainText('15 min walk')
  await snap('directions')
  await panel.getByLabel('Back', { exact: true }).tap()
  await text('Find alternatives').tap()
  await text('Weather').tap()
  await expect(page.getByLabel('Trip', { exact: true })).toHaveCount(0)
  await snap('weather')
  await page.getByText('Discuss with Bee').first().tap()
  await expect(text('Replace Colosseum with Capitoline Museums.')).toBeVisible()
  await snap('bee')
  await button('Put it to a vote').tap()
  await expect(panel).toContainText('Maya voted yes')
  await expect(panel).toContainText('1 of 2 votes')
  await snap('vote')
  await button('Approve change').tap()
  await expect(
    page.getByText('Colosseum replaced with Capitoline Museums.'),
  ).toBeVisible()
  await expect(schedule).toHaveText([
    'Capitoline Museums',
    'Roman Forum',
    'Campo de’ Fiori',
  ])
  await expect(page.locator('.dailyBudget span')).toHaveText([
    'You · €25 / €40',
    'Maya · €10 / €40',
  ])
  await snap('rain')
  await save()
  await expect(page.locator('.historyCard')).toHaveCount(1)
  await text('Rome with friends').tap()
  await expect(page).toHaveURL(new RegExp('#itinerary/' + tripId + '/'))
  for (let i = 0; i < 5; i++) {
    await button('Day ' + (i + 1)).tap()
    await checkStops(page)
    const current = await page.locator('.visit').allInnerTexts()
    if (i === 0) {
      expect(current[0]).toContain('Capitoline Museums')
      expect(current[0]).toContain('09:00')
      expect(current.slice(1)).toEqual(snapshots[0].slice(1))
    } else expect(current).toEqual(snapshots[i])
  }
  await page.goto('/#trips')
  await page.reload()
  await expect(page.locator('.historyCard')).toHaveCount(1)
  await expect(page.locator('.historyCard')).toContainText('Demo')
})

test('Rome opens the latest saved itinerary instead of the dated demo', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/#plan')
  await page.getByText('Rome', { exact: true }).tap()
  for (let n = 1; n < 5; n++) await page.getByLabel('Increase days').tap()
  await page.getByText('Next page').tap()
  await page.getByText('Group trip').tap()
  await page.getByText('Next page').tap()
  await page.getByText('Done').tap()
  await page.getByText('Review group preferences').tap()
  await page.getByText('Generate itinerary').tap()
  await page.getByText('Save', { exact: true }).tap()
  await page.getByText('View my trips').tap()
  await expect(page.locator('.historyCard strong')).toHaveText([
    'Rome with friends',
    'Rome with friends · Demo',
  ])
  await page.locator('.towns a').tap()
  await expect(page.locator('.days button')).toHaveCount(5)
  await page.getByText('Find alternatives').tap()
  const trip = page.getByLabel('Trip', { exact: true })
  await expect(trip.locator('option')).toHaveText([
    'Rome with friends · 5 days',
    'Rome with friends · Demo · 1 day',
  ])
  await page.screenshot({ path: info.outputPath('selector.png') })
  await page.getByText('Weather', { exact: true }).tap()
  await page.getByText('Discuss with Bee').first().tap()
  await expect(trip).toBeVisible()
  await page.screenshot({ path: info.outputPath('chat.png') })
})
