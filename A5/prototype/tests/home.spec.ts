import { test, expect } from '@playwright/test'

test('Home matches mobile layout and all assets load', async ({
  page,
}, info) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.interests a')).toHaveCount(24)
  await expect(page.locator('nav a')).toHaveCount(5)
  expect(Math.round((await page.locator('.map').boundingBox())!.height)).toBe(
    278,
  )
  await page.screenshot({ path: info.outputPath('home.png') })
  for (const width of [320, 375, 430]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 812 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width)
    expect(
      await page
        .locator('img')
        .evaluateAll((imgs) =>
          imgs.every(
            (el) =>
              el instanceof HTMLImageElement &&
              el.naturalWidth > 0 &&
              el.getBoundingClientRect().width > 0,
          ),
        ),
    ).toBe(true)
    await expect(
      page.getByRole('link', { name: 'Start a trip' }),
    ).toBeInViewport()
  }
})
test('Bottom navigation, favorites and drafts', async ({ page }, info) => {
  await page.goto('/')
  const tab = (name: string) =>
    page
      .getByRole('navigation')
      .getByRole('link', { name, exact: true })
      .click()
  for (const name of ['Discover', 'Profile', 'Bee Assistant', 'Home']) {
    await tab(name)
    await expect(page.locator('[aria-current=page]')).toHaveAccessibleName(name)
    await page.evaluate(() =>
      Promise.all([...document.images].map((img) => img.decode())),
    )
    await page.screenshot({ path: info.outputPath(name + '.png') })
  }
  await tab('Discover')
  await page.getByLabel('Favorite Milan').click()
  await page.reload()
  await expect(page.getByLabel('Favorite Milan')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await tab('Start a trip')
  await page.getByText('Create a new trip').click()
  await page.getByLabel('Destination').fill('Ro')
  await page.locator('.matches').getByText('Rome').click()
  await page.getByText('Save draft').click()
  await page.reload()
  await expect(
    page.getByRole('button', { name: /Rome · 1 day Draft/ }),
  ).toBeVisible()
})
test('Home shortcuts, search and interests', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Search destinations').click()
  await page.getByRole('searchbox').fill('ro')
  await page.getByText('Rome').click()
  await expect(page.getByText('Colosseum')).toBeVisible()
  await page.getByLabel('Back').click()
  await expect(page.getByRole('searchbox')).toBeVisible()
  for (const item of [
    'Find Alternatives',
    'Trips',
    'Friends',
    'Favorites',
    'Museums',
    'What are your interests?',
  ]) {
    await page.goto('/#home')
    await page.getByText(item, { exact: true }).click()
    await expect(page.locator('header')).toBeVisible()
  }
})
