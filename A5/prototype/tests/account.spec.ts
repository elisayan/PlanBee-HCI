import { test, expect } from '@playwright/test'
test('Settings previews and saves a name, interests, emoji and uploaded photo', async ({
  page,
}, info) => {
  await page.goto('/#profile')
  await page.getByText('Settings', { exact: false }).click()
  await page.screenshot({ path: info.outputPath('settings.png') })
  await page.getByLabel('Edit display name').click()
  await page.getByLabel('Display name').fill('Elisa')
  await page.getByText('Done').click()
  await page.getByText('Walking').click()
  await page.getByText('Change photo').click()
  await page.getByText('😎').click()
  await page.getByText('Done').click()
  await page.getByText('Save changes').click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Elisa' })).toBeVisible()
  await expect(page.getByText('Walking')).toBeVisible()
  await expect(page.getByText('😎')).toBeVisible()
  await page.goto('/#settings')
  await page.getByText('Change photo').click()
  await page
    .getByLabel('Photo file')
    .setInputFiles('public/figma/discoverFrame.jpg')
  await expect(page.locator('.avatar')).toHaveAttribute('src', /^data:image/)
  await page.getByText('Done').click()
  await page.getByText('Save changes').click()
  await page.reload()
  await expect(page.locator('.avatar')).toHaveAttribute('src', /^data:image/)
})
test('Past destinations open schedules and preserve members after friend removal', async ({
  page,
}, info) => {
  await page.goto('/#friends')
  await page.evaluate(() =>
    Promise.all([...document.images].map((img) => img.decode())),
  )
  await page.screenshot({ path: info.outputPath('friends.png') })
  await page.getByLabel('Remove Maya').click()
  await page.getByText('Undo').click()
  await page.getByLabel('Remove Maya').click()
  await page.reload()
  await expect(page.getByLabel('Remove Maya')).toHaveCount(0)
  await page.goto('/#trips')
  await page.evaluate(() =>
    Promise.all([...document.images].map((img) => img.decode())),
  )
  await page.screenshot({ path: info.outputPath('history.png') })
  for (const city of ['Rome']) {
    await page.locator('.towns').getByText(city).click()
    await expect(page.locator('.visit')).toHaveCount(3)
    await page.getByText('Group members').click()
    await expect(
      page.locator('.person').filter({ hasText: 'Maya' }),
    ).toBeVisible()
    await page.getByText('Back to schedule').click()
    await page.getByLabel('Back to trip history').click()
  }
})

test('Saved trips include future destinations on the map but drafts stay off it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/#plan')
  await page.getByText('Paris', { exact: true }).click()
  await page.getByLabel('Choose travel dates').click()
  await page.getByLabel('Start date').fill('2025-01-03')
  await page.getByLabel('End date').fill('2025-01-03')
  await page.getByText('Done').click()
  await page.getByText('Next page').click()
  await page.getByText('Solo trip').click()
  await page.getByText('Next page').click()
  await page.getByText('Save', { exact: true }).click()
  await page.getByText('View my trips').click()
  await expect(page.locator('.world i')).toHaveCount(2)
  await page.locator('.towns').getByText('Paris').click()
  await expect(page.locator('.visit')).toHaveCount(3)
  await page.getByLabel('Back to trip history').click()
  await expect(page.locator('.historyPage')).toBeVisible()
  await expect(page.locator('main')).toHaveJSProperty('scrollWidth', 320)
  await page.goto('/#plan')
  await page.getByText('Milan', { exact: true }).click()
  await page.getByText('Save draft').click()
  await expect(page.getByText('Milan · 1 day')).toBeVisible()
  await expect(page.locator('.world i')).toHaveCount(2)
  await page.getByText('Milan · 1 day').click()
  await page.getByLabel('Choose travel dates').click()
  await page.getByLabel('Start date').fill('2099-01-03')
  await page.getByText('Done').click()
  await page.getByText('Next page').click()
  await page.getByText('Solo trip').click()
  await page.getByText('Next page').click()
  await page.getByText('Save', { exact: true }).click()
  await page.getByText('View my trips').click()
  await expect(page.getByText('Milan getaway')).toBeVisible()
  await expect(page.locator('.world i')).toHaveCount(3)
  await expect(page.locator('.towns')).toContainText('Milan')
})

test('History keeps different trips with the same title and maps each destination once', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 393, height: 852 })
  await page.goto('/')
  await page.evaluate(() => {
    const list = ['Rome', 'Florence', 'Milan', 'Vienna', 'Prague', 'Rome'].map(
      (city, i) => ({
        id: String(i),
        city,
        days: 1,
        title: i === 2 || i === 4 ? 'my first trip outdoor' : city,
        start: i === 2 || i === 4 ? '2099-02-11' : i === 5 ? '2020-05-01' : '',
        party: 'Solo',
        saved: true,
        schedule: [[]],
        stops: [],
        interests: [],
      }),
    )
    localStorage.setItem('planbee:hideExample', 'true')
    localStorage.setItem('planbee:journeys', JSON.stringify([...list, list[0]]))
    localStorage.setItem('planbee:plans', JSON.stringify([list[0]]))
  })
  await page.goto('/?test=history#trips')
  await expect(page.locator('.historyCard')).toHaveCount(6)
  await expect(page.locator('.world i')).toHaveCount(5)
  await expect(page.locator('.world img')).toHaveCount(1)
  await expect(page.locator('.world i[data-status="Visited"]')).toHaveCount(1)
  await expect(page.locator('.world i[data-status="Upcoming"]')).toHaveCount(2)
  await expect(page.locator('.world i[data-status="No date"]')).toHaveCount(2)
  await expect(page.locator('.towns a').first()).toHaveAccessibleName(
    'Rome · Visited',
  )
  const colors = await page
    .locator('.world i')
    .evaluateAll((nodes) =>
      nodes.map((n) => getComputedStyle(n).backgroundColor),
    )
  expect(new Set(colors).size).toBe(3)
  await expect(page.locator('.towns a')).toHaveText([
    'Rome',
    'Florence',
    'Milan',
    'Vienna',
    'Prague',
  ])
  await page
    .locator('.world')
    .screenshot({ path: info.outputPath('destinations.png') })
  await page.locator('.towns a').getByText('Prague').click()
  await expect(page).toHaveURL(/itinerary\/4\//)
})
test('Regeneration replaces the same trip and Create starts with blank fields', async ({
  page,
}) => {
  await page.goto('/#plan')
  await page.getByText('Rome', { exact: true }).click()
  await page.getByLabel('Trip name').fill('My first trip')
  await page.getByText('Next page').click()
  await page.getByText('Solo trip').click()
  await page.getByText('Next page').click()
  await page.getByText('Save', { exact: true }).click()
  await page.keyboard.press('Escape')
  await page.getByLabel('Back', { exact: true }).click()
  await page.getByText('Next page').click()
  await page.getByText('Save', { exact: true }).click()
  await page.getByText('View my trips').click()
  await expect(page.getByText('My first trip', { exact: true })).toHaveCount(1)
  await page.goto('/#plan')
  await page.getByLabel('Trip name').fill('Old name')
  await page.goto('/#start')
  await page.getByText('Create a new trip').click()
  await expect(page.getByLabel('Trip name')).toHaveValue('')
})

test('World map starts full, separates pins, pans and resets on mobile', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 393, height: 852 })
  await page.goto('/')
  await page.evaluate(() => {
    const list = ['Rome', 'Florence', 'Milan', 'Vienna', 'Prague'].map(
      (city, i) => ({
        id: String(i),
        city,
        days: 1,
        title: city,
        start: ['2020-01-03', '', '2099-01-04', '', '2099-02-11'][i],
        party: 'Solo',
        saved: true,
        schedule: [[]],
        stops: [],
        interests: [],
      }),
    )
    localStorage.setItem('planbee:hideExample', 'true')
    localStorage.setItem('planbee:journeys', JSON.stringify(list))
  })
  await page.goto('/?test=zoom#trips')
  const map = page.locator('.worldCanvas'),
    img = map.locator('img')
  const size = await map.boundingBox()
  const full = async () =>
    expect((await img.boundingBox())!.width).toBeCloseTo(size!.width, 0)
  await full()
  await expect(map).toHaveCSS('touch-action', 'pan-y')
  const plus = page.getByRole('button', { name: 'Zoom in' }),
    reset = page.getByRole('button', { name: 'Show entire world' })
  for (let i = 0; i < 4; i++) await plus.tap()
  await expect(img).toHaveJSProperty('draggable', false)
  expect((await img.boundingBox())!.width).toBeCloseTo(size!.width * 16, 0)
  await page
    .locator('.world')
    .screenshot({ path: info.outputPath('zoomed.png') })
  const x = size!.x + size!.width / 2,
    y = size!.y + size!.height / 2
  const pin = map.locator('i').first()
  const before = await pin.boundingBox()
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 30, y - 20, { steps: 5 })
  await page.mouse.up()
  await expect
    .poll(async () => (await pin.boundingBox())!.x)
    .toBeCloseTo(before!.x + 30, 0)
  await page.getByRole('button', { name: 'Zoom out' }).tap()
  expect((await img.boundingBox())!.width).toBeCloseTo(size!.width * 8, 0)
  await reset.tap()
  await full()
  const client = await page.context().newCDPSession(page)
  const touch = async (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    xs: number[],
  ) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: xs.map((offset, id) => ({ x: x + offset, y, id })),
    })
  await touch('touchStart', [-20, 20])
  await touch('touchMove', [-40, 40])
  await touch('touchMove', [-60, 60])
  await touch('touchEnd', [])
  await expect
    .poll(async () => (await img.boundingBox())!.width)
    .toBeGreaterThan(size!.width * 2)
  await expect(map).toHaveCSS('touch-action', 'none')
  const left = (await img.boundingBox())!.x
  await touch('touchStart', [0])
  await touch('touchMove', [45])
  await touch('touchEnd', [])
  await expect
    .poll(async () => (await img.boundingBox())!.x)
    .toBeCloseTo(left + 45, 0)
  await reset.tap()
  await full()
  await expect(page.locator('.world i')).toHaveCount(5)
})
