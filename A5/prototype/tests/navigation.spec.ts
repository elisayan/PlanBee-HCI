import { test, expect, type Page } from '@playwright/test'
const back = (page: Page) =>
  page.getByRole('button', { name: 'Back', exact: true }).click()
async function invite(page: Page) {
  await page.goto('/#plan')
  await page.getByText('Rome', { exact: true }).click()
  await page.getByText('Next page').click()
  await page.getByText('Group trip').click()
  await page.getByText('Next page').click()
  await expect(page.getByText('1 joined')).toBeVisible()
  await expect(page.locator('dialog')).not.toContainText('Maya')
}
test('Only selected friends appear in the itinerary and its budget', async ({
  page,
}, info) => {
  await invite(page)
  await page.getByText('Invite PlanBee friends').click()
  for (const n of ['Luca', 'Mia'])
    await page.getByRole('button', { name: new RegExp(n) }).click()
  await page.screenshot({ path: info.outputPath('picker.png') })
  await page.getByText('Invite (2)').click()
  await expect(page.getByText('3 joined')).toBeVisible()
  await page.getByText('Done').click()
  await back(page)
  await expect(page.getByText('3 joined')).toBeVisible()
  await page.reload()
  await page.getByText('Done').click()
  await page.getByText('Review group preferences').click()
  await expect(page.locator('.person')).toHaveCount(3)
  await page.getByText('Generate itinerary').click()
  await expect(page.locator('.dailyBudget span')).toHaveCount(3)
  await expect(page.locator('main')).not.toContainText('Maya')
  await back(page)
  await expect(page.locator('.person')).toHaveCount(3)
})
test('Code alone does not add a traveler', async ({ page }) => {
  await invite(page)
  await page.getByText('Done').click()
  await page.getByText('Review group preferences').click()
  await expect(page.locator('.person')).toHaveCount(1)
  await page.getByText('Generate itinerary').click()
  await expect(page.locator('.dailyBudget span')).toHaveCount(1)
  await page.getByText('Group members').click()
  await expect(page.getByText('1 traveler', { exact: true })).toBeVisible()
})
test('Grid adapts and back returns to the same part of Home', async ({
  page,
}) => {
  await page.goto('/')
  for (const [width, cols] of [
    [320, 3],
    [375, 4],
    [430, 5],
  ]) {
    await page.setViewportSize({ width, height: 720 })
    await expect
      .poll(() =>
        page
          .locator('.interests')
          .evaluate(
            (e) => getComputedStyle(e).gridTemplateColumns.split(' ').length,
          ),
      )
      .toBe(cols)
  }
  await page.getByText('Cycling', { exact: true }).click()
  await back(page)
  await expect(page.getByText('Cycling', { exact: true })).toBeInViewport()
})
test('Plan returns to the city and a direct link ends at home', async ({
  page,
}) => {
  await page.goto('/#city/Rome')
  await page.getByLabel('Select Colosseum', { exact: true }).click()
  await page.getByText('Add to itinerary (1)').click()
  await page.getByText('Done').click()
  await expect(page.getByLabel('Destination', { exact: true })).toHaveValue(
    'Rome',
  )
  await back(page)
  await expect(
    page.getByLabel('Select Colosseum', { exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await back(page)
  await expect(page.locator('.homePage')).toBeVisible()
})

test('Trip history always returns home, including after opening a trip', async ({
  page,
}) => {
  await page.goto('/#profile')
  await page.locator('a[href="#trips"]').click()
  await page.locator('.historyCard').first().click()
  await page.getByLabel('Back to trip history').click()
  await expect(page.locator('.historyPage')).toBeVisible()
  await back(page)
  await expect(page.locator('.homePage')).toBeVisible()
  await page.goto('/#itinerary/example')
  await page.getByRole('button', { name: 'Saved', exact: true }).click()
  await page.getByText('View my trips').click()
  await back(page)
  await expect(page).toHaveURL(/#home$/)
  await expect(page.locator('.homePage')).toBeVisible()
})

test('Home shortcut appears only without the tab bar and preserves study mode', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 })
  const home = page.getByRole('link', { name: 'Home', exact: true })
  for (const route of [
    'start',
    'plan',
    'join',
    'friends',
    'settings',
    'trips',
    'favorites',
    'map',
    'city/Rome',
    'interests',
    'interest/Culture',
    'alternatives',
    'community/Paris',
  ]) {
    await page.goto('/?study=1#' + route)
    await expect(page.locator('main .homeLink')).toBeVisible()
    await expect(home).toHaveCount(1)
    await expect(home).toBeInViewport()
    await home.tap()
    await expect(page).toHaveURL(/\?study=1#home$/)
    await expect(page.locator('nav')).toBeVisible()
  }
  for (const route of ['home', 'search', 'profile', 'discover', 'bee']) {
    await page.goto('/?study=1#' + route)
    await expect(page.locator('nav')).toBeVisible()
    await expect(home).toHaveCount(1)
  }
})
