import { test, expect } from '@playwright/test'
test('All community routes show six mapped visits and load Figma assets', async ({
  page,
}, info) => {
  await page.goto('/#discover')
  for (const city of [
    'Paris',
    'Florence',
    'Milan',
    'Naples',
    'London',
    'Venice',
  ]) {
    await page.getByText(city, { exact: true }).click()
    await expect(page.locator('.visit')).toHaveCount(6)
    await expect(page.locator('.routeMap button')).toHaveCount(6)
    await expect(page.locator('.routeSegment')).toHaveCount(5)
    await page.evaluate(() =>
      Promise.all([...document.images].map((img) => img.decode())),
    )
    if (city === 'Paris')
      await page.screenshot({ path: info.outputPath('preview.png') })
    await page.locator('.routeMap button').last().click()
    await expect(page.locator('.visitCard').last()).toBeInViewport()
    await page.getByLabel('Back', { exact: true }).click()
  }
})
test('Favorite from detail, edit a copy and keep the original intact', async ({
  page,
}, info) => {
  await page.goto('/#discover')
  await page.getByText('Milan', { exact: true }).click()
  await page.getByLabel('Favorite Milan').click()
  await page.goto('/#favorites')
  await page.reload()
  await page.screenshot({ path: info.outputPath('favorites.png') })
  await page.getByText('Milan', { exact: true }).click()
  await page.getByText('Copy & edit itinerary', { exact: false }).click()
  await expect(page.locator('time').nth(1)).toHaveText('10:30')
  await page.getByText('Edit', { exact: true }).click()
  await page.getByLabel('Move down Milan Cathedral').click()
  await page.getByText('Save', { exact: true }).click()
  await page.reload()
  await expect(page.locator('.visitCard strong').first()).toHaveText(
    'Galleria Vittorio Emanuele II',
  )
  await page.goto('/#favorites')
  await page.getByText('Milan', { exact: true }).click()
  await expect(page.locator('.visitCard strong').first()).toHaveText(
    'Milan Cathedral',
  )
  await page.getByLabel('Favorite Milan').click()
  await page.goto('/#favorites')
  await expect(page.locator('article')).toHaveCount(2)
  await page.goto('/#trips')
  await page.getByText('Milan · My itinerary').click()
  await expect(page.locator('.visitCard strong').first()).toHaveText(
    'Galleria Vittorio Emanuele II',
  )
})
test('Small phone keeps favorites separate and preview usable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/#city/Paris')
  await page.getByLabel('Favorite Eiffel Tower').click()
  await page.goto('/#favorites')
  await page.getByText('Places', { exact: true }).click()
  await expect(page.getByText('Eiffel Tower')).toBeVisible()
  await page.getByText('Itineraries', { exact: true }).click()
  await page.getByText('Paris', { exact: true }).click()
  await page.getByLabel('Show Luxembourg Gardens').click()
  await expect(
    page.getByText('Luxembourg Gardens', { exact: true }),
  ).toBeInViewport()
  await expect(
    page.getByText('Copy & edit itinerary', { exact: false }),
  ).toBeInViewport()
})
