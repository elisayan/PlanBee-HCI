import { test, expect } from '@playwright/test'
import { cities, results, groups } from '../src/catalog'
import { places } from '../src/data'
import { generate, fresh } from '../src/trips'
test('Every interest points to selectable places, including local picks', () => {
  expect(Object.keys(cities)).toHaveLength(16)
  for (const tag of ['Local picks', ...Object.values(groups).flat()]) {
    expect(results[tag].length).toBeGreaterThan(0)
    for (const [city, place] of results[tag]) {
      expect(places[city]).toContain(place)
      const trip = generate({
        ...fresh(),
        city,
        stops: [place],
        party: 'Group',
      })
      const stops = trip.schedule.flat()
      expect(stops).toContain(place)
      expect(new Set(stops).size).toBe(3)
      expect(trip.beePicks).toHaveLength(2)
    }
  }
})
test('Search abroad, review, edit and complete the day without restoring a removed place', async ({
  page,
}, info) => {
  await page.goto('/#search')
  const snap = async (name: string) => {
    await page.evaluate(() =>
      Promise.all([...document.images].map((img) => img.decode())),
    )
    await page.screenshot({ path: info.outputPath(name + '.png') })
  }
  await snap('italy')
  await page.getByText('Abroad').click()
  await snap('abroad')
  await page.getByRole('searchbox').fill('baR')
  await expect(page.locator('.cities a')).toHaveCount(1)
  await page.getByText('Barcelona', { exact: true }).click()
  await snap('city')
  for (const t of ['Casa Milà', 'Sagrada Família', 'Casa Batlló'])
    await page.getByLabel('Select ' + t).click()
  await page.getByText('Add to itinerary (3)').click()
  await page.getByRole('dialog').getByText('Casa Milà').click()
  await snap('review')
  await page.getByText('Done').click()
  await page.getByLabel('Trip name').fill('Catalonia')
  await page.getByText('Edit places').click()
  await page.getByText('Add to itinerary (2)').click()
  await page.getByText('Done').click()
  await expect(page.getByLabel('Trip name')).toHaveValue('Catalonia')
  await page.getByText('Next page').click()
  await page.getByText('Solo trip').click()
  await page.getByText('Next page').click()
  await expect(page.locator('.visitCard strong')).toHaveCount(3)
  const stops = await page.locator('.visitCard strong').allTextContents()
  expect(stops).toEqual(
    expect.arrayContaining(['Sagrada Família', 'Casa Batlló']),
  )
  expect(stops).not.toContain('Casa Milà')
  await expect(page.locator('.routeMap button')).toHaveCount(3)
  await expect(page.getByText('Bee pick', { exact: true })).toHaveCount(1)
})
test('Interest filters, favorites and same-city review', async ({
  page,
}, info) => {
  await page.goto('/#interests')
  await page.screenshot({ path: info.outputPath('interests.png') })
  await page.getByText('Local picks').click()
  await expect(
    page.getByText('Try fresh pasta in the market lanes.'),
  ).toBeVisible()
  await page.getByLabel('Back').click()
  await page.getByText('Museums', { exact: true }).click()
  await page.getByLabel('Favorite British Museum').click()
  await page.screenshot({ path: info.outputPath('museums.png') })
  await page.getByLabel('Select Louvre Museum').click()
  await expect(
    page.getByRole('dialog').getByText('British Museum'),
  ).toHaveCount(0)
  await page.getByText('Done').click()
  await page.reload()
  await expect(page.getByLabel('Destination')).toHaveValue('Paris')
  await expect(page.locator('.included div')).toHaveCount(1)
  await page.getByText('Next page').click()
  await page.getByText('Solo trip').click()
  await page.getByText('Next page').click()
  await expect(page.locator('.visitCard strong')).toHaveCount(3)
  await expect(page.getByText('Louvre Museum', { exact: true })).toBeVisible()
  await expect(page.getByText('Bee pick', { exact: true })).toHaveCount(2)
  await page.goto('/#favorites')
  await page.getByText('Places', { exact: true }).click()
  await expect(page.getByText('British Museum', { exact: true })).toBeVisible()
})
