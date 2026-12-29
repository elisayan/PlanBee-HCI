import { test, expect } from '@playwright/test'
test('Trip history keeps just one sample, allows cancellation and persists deletion', async ({
  page,
}) => {
  await page.goto('/#trips')
  await expect(page.locator('.historyCard')).toHaveCount(1)
  await page.getByLabel('Delete Rome with friends').click()
  await page.getByText('Cancel').click()
  await page.getByLabel('Delete Rome with friends').click()
  await page.getByRole('button', { name: 'Delete trip' }).click()
  await page.reload()
  await expect(page.locator('.historyCard')).toHaveCount(0)
  await expect(page.locator('.world i')).toHaveCount(0)
})
test('Shortening keeps manual additions from all four sources and drops excess Bee picks', async ({
  page,
}, info) => {
  await page.goto('/')
  await page.getByLabel('Explore the map').click()
  await page.getByLabel('Show Trevi Fountain').click()
  await page.getByLabel('Favorite Trevi Fountain').click()
  await page.screenshot({ path: info.outputPath('map.png') })
  await page.goto('/#itinerary/example')
  const dialog = page.getByRole('dialog')
  await page.getByLabel('Change trip length').click()
  await dialog.getByText('2 days · 1 night', { exact: true }).click()
  await expect(dialog.getByRole('status')).toContainText('3 new visits')
  const original = await page.locator('.visitCard strong').allTextContents()
  await dialog.getByText('Apply changes').click()
  await expect(page.getByRole('button', { name: 'Day 2' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('.pickSource')).toHaveCount(3)
  const added = await page.locator('.visitCard strong').allTextContents()
  expect(new Set([...original, ...added]).size).toBe(6)
  await page.reload()
  await expect(page.locator('.visitCard strong')).toHaveText(added)
  await page.screenshot({ path: info.outputPath('added-day.png') })
  await page.getByRole('button', { name: 'Day 1' }).click()
  await expect(page.locator('.visitCard strong')).toHaveText(original)
  await page.getByRole('button', { name: 'Day 2' }).click()
  await page.getByText('Add a place').click()
  await page.screenshot({ path: info.outputPath('add.png') })
  await expect(dialog.locator('img')).toHaveCount(4)
  expect(
    await dialog
      .locator('img')
      .evaluateAll((imgs) =>
        imgs.every(
          (el) =>
            (el as HTMLImageElement).naturalWidth > 0 &&
            el.getBoundingClientRect().width > 0,
        ),
      ),
  ).toBe(true)
  await dialog.getByText('Favourites').click()
  await dialog.getByText('Trevi Fountain').click()
  for (const source of ['Nearby places', 'Bee suggestions', 'Search places']) {
    await page.getByText('Add a place').click()
    await dialog.getByText(source).click()
    if (source === 'Search places')
      await dialog.getByRole('searchbox').fill('janiculum')
    await dialog.locator('.source').first().click()
  }
  await expect(page.locator('.visit')).toHaveCount(7)
  const manual = await page
    .locator('.visitCard')
    .filter({ hasText: 'Your pick' })
    .locator('strong')
    .allTextContents()
  expect(manual).toHaveLength(4)
  await page.getByLabel('Change trip length').click()
  await dialog.getByText('1 day · 0 nights', { exact: true }).click()
  await expect(dialog.getByRole('status')).toContainText('4 visits')
  await expect(dialog.getByRole('status')).toContainText('6 suggestions')
  await dialog.getByText('Apply changes').click()
  await page.reload()
  await expect(page.locator('.visit')).toHaveCount(4)
  expect(
    (await page.locator('.visitCard strong').allTextContents()).sort(),
  ).toEqual(manual.sort())
  await expect(page.locator('.days button')).toHaveCount(1)
})
test('Copies accept invitations and new places, Bee can reorder and undo', async ({
  page,
}, info) => {
  await page.goto('/#community/Paris')
  await page.getByText('Copy & edit itinerary').click()
  await page.getByText('Group members').click()
  await page.getByText('Invite travelers').click()
  await page.getByText('Invite PlanBee friends').click()
  await page.getByRole('button', { name: /Luca/ }).click()
  await page.getByText('Invite (1)').click()
  await expect(page.locator('.person')).toHaveCount(2)
  await page.screenshot({ path: info.outputPath('members.png') })
  await page.getByText('View preferences').click()
  await expect(page.locator('.person dl')).toHaveCount(2)
  await page.getByText('Back to schedule').click()
  await page.getByText('Add a place').click()
  await page.getByText('Search places').click()
  await page.getByText('Arc de Triomphe').click()
  const stops = page.locator('.visitCard strong')
  const names = await stops.allTextContents()
  await page.getByText('Optimize route with Bee').click()
  await page.screenshot({ path: info.outputPath('optimize.png') })
  const times = await page.locator('.estimate strong').innerText()
  const sum = async () =>
    (await page.locator('.leg').allTextContents()).reduce(
      (s, t) => s + parseInt(t, 10),
      0,
    )
  expect(times).toContain((await sum()) + ' min →')
  await page.getByText('Apply route').click()
  expect(times).toContain('→ ' + (await sum()) + ' min')
  expect(await stops.allTextContents()).not.toEqual(names)
  await page.getByText('Undo').click()
  await expect(stops).toHaveText(names)
  await page.reload()
  await page.getByText('Group members').click()
  await expect(page.locator('.person')).toHaveCount(2)
})
test('Map saves a place in a trip or the plan', async ({ page }) => {
  await page.goto('/#map')
  await page.getByLabel('Show Trevi Fountain').click()
  await page.getByLabel('Add to existing trip').selectOption('example')
  await page.getByText('Add to Day 1').click()
  await expect(page.locator('.visitCard strong').last()).toHaveText(
    'Trevi Fountain',
  )
  await page.goto('/#map')
  await page.getByLabel('City', { exact: true }).selectOption('Milan')
  await page.getByLabel('Show Sforza Castle').click()
  await page.getByText('Add to plan').click()
  await expect(page.getByLabel('Destination')).toHaveValue('Milan')
  await expect(page.locator('.included')).toContainText('Sforza Castle')
})

test('Shortening previews balanced days, supports cancellation and persists the approved order', async ({
  page,
}, info) => {
  await page.goto('/#itinerary/example')
  const dialog = page.getByRole('dialog')
  async function pick(label: string) {
    await page.getByLabel('Change trip length').click()
    await dialog.getByText(label, { exact: true }).click()
  }
  await pick('3 days · 2 nights')
  await dialog.getByText('Apply changes').click()
  await pick('2 days · 1 night')
  await dialog.getByText('Cancel').click()
  await expect(page.locator('.days button')).toHaveCount(3)
  await pick('2 days · 1 night')
  await expect(dialog.getByRole('status')).toContainText('3 suggestions')
  const days = dialog.locator('details:not(.omittedPicks)')
  await expect(days).toHaveCount(2)
  const expected: string[][] = []
  for (let i = 0; i < 2; i++) {
    const row = days.nth(i)
    await row.locator('summary').click()
    expected.push(await row.locator('li').allTextContents())
    if (i === 0) await page.screenshot({ path: info.outputPath('shorter.png') })
    await row.locator('summary').click()
  }
  expect(expected.map((d) => d.length).sort()).toEqual([3, 3])
  await dialog.getByText('Apply changes').click()
  await page.reload()
  await expect(page.locator('.days button')).toHaveCount(2)
  for (let i = 0; i < 2; i++) {
    await page
      .getByRole('button', { name: 'Day ' + (i + 1), exact: true })
      .click()
    await expect(page.locator('.visitCard strong')).toHaveText(expected[i])
  }
})

test('Preview lets travelers swap suggestions, reset, cancel and persist only the approved selection', async ({
  page,
}, info) => {
  await page.goto('/#itinerary/example')
  const dialog = page.getByRole('dialog')
  async function pick(label: string) {
    await page.getByLabel('Change trip length').click()
    await dialog.getByText(label, { exact: true }).click()
  }
  await pick('3 days · 2 nights')
  await dialog.getByText('Apply changes').click()
  await pick('2 days · 1 night')
  const open = () => dialog.getByRole('button', { name: /^Bee picks/ }).click()
  await open()
  const active = dialog.locator('label:has(input:checked)')
  const inactive = dialog.locator('label:has(input:not(:checked))')
  await expect(active).toHaveCount(6)
  const omit = await active.first().innerText()
  const keep = await inactive.first().innerText()
  const checkbox = (name: string) =>
    dialog.getByRole('checkbox', { name, exact: true })
  await checkbox(omit).uncheck()
  await expect(active).toHaveCount(5)
  await dialog.getByText('Reset').click()
  await expect(checkbox(omit)).toBeChecked()
  await checkbox(omit).uncheck()
  await dialog.getByText('Cancel').click()
  await expect(page.locator('.days button')).toHaveCount(3)
  await pick('2 days · 1 night')
  await open()
  await expect(checkbox(omit)).toBeChecked()
  await checkbox(omit).uncheck()
  await checkbox(keep).check()
  await page.screenshot({ path: info.outputPath('choose-picks.png') })
  await dialog.getByText('Daily plan').click()
  const expected = await dialog.locator('li').allTextContents()
  expect(expected).toContain(keep)
  expect(expected).not.toContain(omit)
  await dialog.getByText('Apply changes').click()
  await page.reload()
  const actual: string[] = []
  for (const day of ['Day 1', 'Day 2']) {
    await page.getByRole('button', { name: day, exact: true }).click()
    actual.push(...(await page.locator('.visitCard strong').allTextContents()))
  }
  expect(actual).toEqual(expected)
  await pick('1 day · 0 nights')
  await open()
  await expect(checkbox(keep)).toHaveCount(0)
  await expect(checkbox(omit)).toHaveCount(0)
})
test('Extra days let travelers keep only checked suggestions without editing earlier days', async ({
  page,
}, info) => {
  await page.goto('/#itinerary/example')
  const dialog = page.getByRole('dialog')
  const original = await page.locator('.visitCard strong').allTextContents()
  const open = async () => {
    await page.getByLabel('Change trip length').click()
    await dialog.getByText('3 days · 2 nights', { exact: true }).click()
    await expect(dialog.locator('summary')).toHaveText([
      'Day 2 · 3 visits',
      'Day 3 · 3 visits',
    ])
    await dialog.getByRole('button', { name: /^Bee picks/ }).click()
  }
  await open()
  const checks = dialog.getByRole('checkbox')
  await expect(checks).toHaveCount(6)
  await checks.first().uncheck()
  await dialog.getByText('Reset').click()
  await expect(checks.first()).toBeChecked()
  await checks.first().uncheck()
  await dialog.getByText('Cancel').click()
  await expect(page.locator('.days button')).toHaveCount(1)
  await open()
  await expect(checks.first()).toBeChecked()
  await checks.nth(1).uncheck()
  const selected = await dialog
    .locator('label:has(input:checked) span')
    .allTextContents()
  await page.screenshot({ path: info.outputPath('extension.png') })
  await dialog.getByText('Daily plan').click()
  await expect(dialog.locator('summary')).toHaveText([
    'Day 2 · 2 visits',
    'Day 3 · 3 visits',
  ])
  await dialog.getByRole('button', { name: /^Bee picks/ }).click()
  for (let i = 3; i < 6; i++) await checks.nth(i).uncheck()
  await expect(dialog.getByRole('status')).toContainText('One day is free')
  await dialog.getByText('Apply changes').click()
  await page.reload()
  await expect(page.locator('.visitCard strong')).toHaveText(
    selected.slice(0, 2),
  )
  await page.getByRole('button', { name: 'Day 3', exact: true }).click()
  await expect(page.locator('.visit')).toHaveCount(0)
  await page.getByRole('button', { name: 'Day 1', exact: true }).click()
  await expect(page.locator('.visitCard strong')).toHaveText(original)
})
