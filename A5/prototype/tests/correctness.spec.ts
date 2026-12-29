import { test, expect } from '@playwright/test'
import { fresh, generate } from '../src/trips'
import { places } from '../src/data'
import { dailyBalance } from '../src/travel'

test('Solo suggestions use local admission prices and daily limits', () => {
  for (const city of Object.keys(places)) {
    for (const budget of ['Up to €40', '€40–80']) {
      const t = generate({ ...fresh(), party: 'Solo', city, days: 2, budget })
      expect(t.schedule.flat().length).toBeGreaterThan(0)
      for (let d = 0; d < t.days; d++)
        expect(dailyBalance(t, d).over, city).toBe(false)
      if (city === 'Paris') expect(new Set(t.schedule.flat()).size).toBe(6)
    }
  }
})

test('History and visited cities use the last save, not the current edit', async ({
  page,
}) => {
  await page.goto('/#itinerary/example')
  const first = page.locator('.visitCard strong').first()
  async function reorder() {
    await page.getByText('Edit', { exact: true }).click()
    await page.getByLabel('Move down Colosseum').click()
    await expect(first).toHaveText('Roman Forum')
  }
  await reorder()
  await page.reload()
  await expect(first).toHaveText('Roman Forum')
  await page.goto('/#trips')
  await expect(page.locator('.world i')).toHaveCount(1)
  await page.locator('.towns').getByText('Rome').click()
  await expect(first).toHaveText('Colosseum')
  await reorder()
  await page.getByText('Save', { exact: true }).click()
  await page.getByText('View my trips').click()
  await page.reload()
  await page.locator('.historyCard').first().click()
  await expect(first).toHaveText('Roman Forum')
})

test('Joining a saved trip keeps the host order without copying private tickets', async ({
  page,
}) => {
  await page.goto('/#itinerary/example')
  const ticket = page.getByLabel('Tickets & bookings for Colosseum')
  await ticket.click()
  await page.getByText('Create sample pass').click()
  await page.getByText('Back to schedule').click()
  await page.getByText('Edit', { exact: true }).click()
  await page.getByLabel('Move down Colosseum').click()
  const names = await page.locator('.visitCard strong').allTextContents()
  await page.getByText('Save', { exact: true }).click()
  await page.getByText('View my trips').click()
  await page.goto('/#join')
  await page.getByLabel('Trip code').fill('12345')
  await page.getByText('Join trip', { exact: true }).click()
  await page.getByText('Review group preferences').click()
  await page.getByText('Generate itinerary').click()
  await expect(page.locator('.visitCard strong')).toHaveText(names)
  await ticket.click()
  await expect(page.getByRole('dialog')).toContainText('Not booked')
})

test('Shortening protects an explicitly booked Bee pick, including after saving', async ({
  page,
}) => {
  await page.goto('/#plan')
  await page.getByText('Rome', { exact: true }).click()
  await page.getByLabel('Increase days').click()
  await page.getByText('Next page').click()
  await page.getByText('Solo trip').click()
  await page.getByText('Next page').click()
  await page.getByRole('button', { name: 'Day 2' }).click()
  const ticket = page.getByLabel('Tickets & bookings for Vatican Museums')
  await ticket.click()
  const panel = page.getByRole('dialog')
  await expect(panel).toContainText('Not booked')
  await panel.getByText('Create sample pass').click()
  await panel.getByText('Back to schedule').click()
  await page.getByLabel('Change trip length').click()
  await panel.getByText('1 day · 0 nights', { exact: true }).click()
  await panel.getByText('Bee picks', { exact: false }).first().click()
  await expect(panel.locator('.pickChecks')).not.toContainText(
    'Vatican Museums',
  )
  await panel.getByText('Apply changes').click()
  await page.getByText('Save', { exact: true }).click()
  await page.getByText('View my trips').click()
  await page.getByText('Rome getaway').click()
  await ticket.click()
  await expect(panel).toContainText('Confirmed')
})
